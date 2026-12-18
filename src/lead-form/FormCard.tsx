import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { MAX_URGENCY } from './types';
import type { UrgencyElement, UrgencyLive } from './types';
import { isDark } from './color';
import type { ClipboardEvent, KeyboardEvent } from 'react';
import { formatPhone, useLeadFlow } from './LeadFlow';
import type { Field } from './LeadFlow';
import { assets } from './defaults';
import { COUNTRIES, Flag } from './countries';
import type { CountryIso } from './countries';
import { intentCopy, useSurfaceIntent } from './intent';
import { formatDeadline, useCountdown } from './useCountdown';
import { Chevron, Spinner, Users, VerifiedTick, trustIcons } from './icons';

const pad = (n: number) => String(n).padStart(2, '0');

function Countdown({ deadline }: { deadline: string }) {
  const { d, h, m, s } = useCountdown(deadline);
  return (
    <div className="lf-countdown" role="timer" aria-label="Time left to apply">
      {[
        [d, 'd'],
        [h, 'h'],
        [m, 'm'],
        [s, 's'],
      ].map(([v, u]) => (
        <span key={u} className="lf-countdown__box">
          {pad(v as number)}
          <small>{u}</small>
        </span>
      ))}
    </div>
  );
}

const urgencyKey = { 'social-proof': 'socialProof', countdown: 'countdown', seats: 'seats' } as const;

/** Polls the API for one element when it is shown and set to real-time. */
function useLiveUrgency(type: UrgencyElement, on: boolean) {
  const { config, api } = useLeadFlow();
  const [live, setLive] = useState<UrgencyLive | null>(null);
  const seconds = config.urgency.refreshSeconds;
  useEffect(() => {
    setLive(null);
    if (!on) return;
    let alive = true;
    const load = () =>
      api.getUrgency(type).then(
        (v) => alive && setLive(v),
        () => {}, // keep last value / manual fallback
      );
    load();
    const id = setInterval(load, Math.max(10, seconds) * 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [api, type, on, seconds]);
  return live;
}

/** Resolves the (up to two) urgency elements: manual config, or live API data with manual as fallback. */
function useUrgency() {
  const { config } = useLeadFlow();
  const u = config.urgency;
  const shown = (t: UrgencyElement) => u.types.slice(0, MAX_URGENCY).includes(t);
  const isLive = (t: UrgencyElement) => shown(t) && u[urgencyKey[t]].source === 'live';
  const proof = useLiveUrgency('social-proof', isLive('social-proof'));
  const cd = useLiveUrgency('countdown', isLive('countdown'));
  const seats = useLiveUrgency('seats', isLive('seats'));
  return {
    shown,
    proofLive: isLive('social-proof') && !!proof,
    seatsLive: isLive('seats') && !!seats,
    count: proof?.count ?? u.socialProof.count,
    deadline: cd?.deadline ?? u.countdown.deadline,
    percent: seats?.percent ?? u.seats.percent,
    batch: seats?.batch ?? u.seats.batch,
  };
}

const LiveDot = () => <span className="lf-live" title="Live" aria-label="Live data" />;

export function FormHeader() {
  const { config } = useLeadFlow();
  const copy = intentCopy(config, useSurfaceIntent());
  const u = useUrgency();
  const { socialProof, countdown } = config.urgency;
  return (
    <>
      <div className="lf-head">
        <h2 className="lf-title">{copy.title}</h2>
        <p className="lf-sub">{copy.subtitle}</p>
        {u.shown('social-proof') && (
          <div className="lf-proof">
            <img src={socialProof.avatars} alt="" />
            <span>
              <b>{u.count}</b> {socialProof.text}
            </span>
            {u.proofLive && <LiveDot />}
          </div>
        )}
      </div>
      {(u.shown('countdown') || u.shown('seats')) && (
        <div className="lf-urgency">
          {u.shown('countdown') && (
            <div className="lf-urgency__row">
              <span className="lf-urgency__label">
                {countdown.label} <b>{formatDeadline(u.deadline)}</b>
              </span>
              <Countdown deadline={u.deadline} />
            </div>
          )}
          {u.shown('seats') && (
            <div className="lf-seats">
              <div className="lf-seats__fill" style={{ width: `${Math.min(100, Math.max(0, u.percent))}%` }} />
              <span className="lf-seats__text">
                <Users />
                <span>
                  <b>{u.percent}% Seat Filled</b> for {u.batch}
                </span>
                {u.seatsLive && <LiveDot />}
              </span>
            </div>
          )}
        </div>
      )}
    </>
  );
}

function OtpBlock({ showLabel = true }: { showLabel?: boolean }) {
  const { values, otp, otpError, phoneStatus, resendIn, setOtp, resendOtp, config, submitting, apiError, country } = useLeadFlow();
  const busy = phoneStatus === 'verifying' || phoneStatus === 'sending' || submitting;
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const len = config.otp.length;

  useEffect(() => {
    const first = refs.current[0];
    // The banner and the overlay share one lead, so both show this block: only the one in front takes focus.
    if (first?.closest('.lf-card--banner') && document.querySelector('.lf-overlay')) return;
    if (phoneStatus === 'otp' && !otpError && otp === '') first?.focus();
    if (otpError) first?.focus();
  }, [phoneStatus, otpError, otp]);

  const onChange = (i: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    if (otpError) {
      // After a wrong code, the next keystroke starts a fresh attempt.
      setOtp(digit);
      refs.current[digit ? 1 : 0]?.focus();
      return;
    }
    const at = Math.min(i, otp.length); // digits stay contiguous
    const next = digit ? otp.slice(0, at) + digit + otp.slice(at + 1) : otp.slice(0, at) + otp.slice(at + 1);
    setOtp(next);
    if (digit) refs.current[Math.min(at + 1, len - 1)]?.focus();
  };
  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    // Handle digits here so retyping the same digit over a selected box still registers.
    if (/^\d$/.test(e.key) && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      onChange(i, e.key);
      return;
    }
    if (e.key === 'Backspace' && !otp[i] && i > 0) {
      refs.current[i - 1]?.focus();
      setOtp(otp.slice(0, i - 1));
    }
  };
  const onPaste = (e: ClipboardEvent) => {
    e.preventDefault();
    const code = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, len);
    setOtp(code);
    refs.current[Math.min(code.length, len - 1)]?.focus();
  };

  return (
    <div className={`lf-otp${otpError ? ' is-error' : ''}`} role="group" aria-label="One-time password">
      {showLabel && (
        <div className="lf-otp__label">
          Enter {len}-digit OTP sent to <b>{formatPhone(values.phone, country.dial)}</b>
        </div>
      )}
      <div className="lf-otp__boxes" onPaste={onPaste} style={{ gridTemplateColumns: `repeat(${len}, 1fr)` }}>
        {Array.from({ length: len }).map((_, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`OTP digit ${i + 1}`}
              value={otp[i] ?? ''}
              disabled={busy}
              onChange={(e) => onChange(i, e.target.value)}
              onKeyDown={(e) => onKey(i, e)}
              onFocus={(e) => e.target.select()}
            />
        ))}
      </div>
      <div className="lf-otp__meta">
        {otpError || apiError ? (
          <span className="lf-otp__err" role="alert">
            {otpError ? 'Incorrect OTP. Please try again.' : apiError}
          </span>
        ) : phoneStatus === 'verifying' || submitting ? (
          <span>Verifying…</span>
        ) : (
          <span />
        )}
        {phoneStatus === 'sending' ? (
          <span />
        ) : resendIn > 0 ? (
          <span>Resend OTP in 0:{pad(resendIn)}</span>
        ) : (
          <span>
            Didn't get it?{' '}
            <button type="button" className="lf-link lf-link--u" onClick={resendOtp}>
              Resend OTP
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

/** `card` style: a label above each field (with a red asterisk); placeholders lose their asterisk. */
function useLabelled() {
  return useLeadFlow().config.brand.formStyle === 'card';
}
const FieldLabel = ({ text }: { text: string }) => (
  <span className="lf-flabel" aria-hidden="true">
    {text}
    <i>*</i>
  </span>
);

/** Other fields stay locked until the phone is verified (when OTP is on). */
function useLocked() {
  const { config, phoneStatus, otpAfterForm } = useLeadFlow();
  return config.otp.enabled && !otpAfterForm && phoneStatus !== 'verified';
}

/** Why a field is disabled, worded for the step the visitor is on. */
function useLockReason() {
  const { phoneStatus } = useLeadFlow();
  return phoneStatus === 'otp' || phoneStatus === 'verifying' || phoneStatus === 'sending'
    ? 'Enter the OTP sent to your phone to fill this'
    : 'Verify your phone number first to fill this';
}

/** Shows the reason on hover (CSS) and briefly on tap, since phones have no hover. */
function useTapTip() {
  const [shown, setShown] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = () => {
    setShown(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(false), 2200);
  };
  return { shown, flash };
}

/** Clicking a locked field sends the visitor back to the phone / OTP step. */
const focusPhoneStep = (el: HTMLElement) => {
  const body = el.closest('.lf-body');
  const target = body?.querySelector<HTMLInputElement>('.lf-otp__boxes input:not([disabled])') ?? body?.querySelector<HTMLInputElement>('input[type="tel"]');
  target?.focus();
};

function TextField({ field, placeholder, label, hint, type = 'text' }: { field: Field; placeholder: string; label: string; hint: string; type?: string }) {
  const { values, errors, autofilled, setValue, blur } = useLeadFlow();
  const labelled = useLabelled();
  const locked = useLocked();
  const reason = useLockReason();
  const tip = useTapTip();
  const err = locked ? undefined : errors[field];
  const filled = !!values[field] && !err;
  return (
    <div
      className={`lf-fieldwrap${locked ? ' has-tip' : ''}${tip.shown ? ' tip-on' : ''}`}
      data-tip={locked ? reason : undefined}
      onClick={
        locked
          ? (e) => {
              tip.flash();
              focusPhoneStep(e.currentTarget);
            }
          : undefined
      }
    >
      {labelled && <FieldLabel text={label} />}
      <label className={`lf-field${err ? ' is-error' : ''}${filled ? ' is-filled' : ''}${autofilled[field] ? ' is-auto' : ''}${locked ? ' is-locked' : ''}`}>
        <input
          disabled={locked}
          type={type}
          value={values[field]}
          placeholder={labelled ? hint : placeholder}
          aria-label={labelled ? label : placeholder}
          aria-invalid={!!err}
          autoComplete={field === 'name' ? 'name' : field === 'email' ? 'email' : 'off'}
          onChange={(e) => setValue(field, e.target.value)}
          onBlur={() => blur(field)}
        />
      </label>
      {err && <span className="lf-err">{err}</span>}
    </div>
  );
}

function SelectField({ field, placeholder, label, hint, options }: { field: Field; placeholder: string; label: string; hint: string; options: string[] }) {
  const { values, errors, setValue, blur } = useLeadFlow();
  const labelled = useLabelled();
  const locked = useLocked();
  const reason = useLockReason();
  const tip = useTapTip();
  const err = locked ? undefined : errors[field];
  const filled = !!values[field];
  return (
    <div
      className={`lf-fieldwrap${locked ? ' has-tip' : ''}${tip.shown ? ' tip-on' : ''}`}
      data-tip={locked ? reason : undefined}
      onClick={
        locked
          ? (e) => {
              tip.flash();
              focusPhoneStep(e.currentTarget);
            }
          : undefined
      }
    >
      {labelled && <FieldLabel text={label} />}
      <label className={`lf-field lf-field--select${err ? ' is-error' : ''}${filled ? ' is-filled' : ''}${locked ? ' is-locked' : ''}`}>
        <select
          disabled={locked}
          value={values[field]}
          aria-label={labelled ? label : placeholder}
          className={filled ? '' : 'is-placeholder'}
          onChange={(e) => {
            setValue(field, e.target.value);
            blur(field);
          }}
          onBlur={() => blur(field)}
        >
          <option value="" disabled>
            {labelled ? hint : placeholder}
          </option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <Chevron />
      </label>
      {err && <span className="lf-err">{err}</span>}
    </div>
  );
}

/** Country code button + searchable list (India first). Closes on pick, Esc or a click outside. */
function CountryPicker({ disabled }: { disabled: boolean }) {
  const { country, setCountry } = useLeadFlow();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const q = query.trim().toLowerCase().replace(/^\+/, '');
  const list = q ? COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.dial.startsWith(q)) : COUNTRIES;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const choose = (iso: CountryIso) => {
    setCountry(iso);
    setOpen(false);
    setQuery('');
    // Back to the number, which may now need more or fewer digits.
    setTimeout(() => root.current?.closest('.lf-field')?.querySelector<HTMLInputElement>('input[type="tel"]')?.focus(), 0);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation(); // don't close the whole form overlay
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, list.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (list[active]) choose(list[active].iso);
    }
  };

  return (
    <div className="lf-ccpick" ref={root}>
      <button
        type="button"
        className="lf-ccbtn"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country code: ${country.name} +${country.dial}`}
        onClick={() => {
          setOpen((o) => !o);
          setActive(0);
        }}
      >
        <Flag iso={country.iso} />
        <span>+{country.dial}</span>
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true">
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="lf-ccpop">
          <input
            autoFocus
            className="lf-ccpop__search"
            placeholder="Search country or code"
            aria-label="Search country or code"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
          />
          <ul role="listbox" aria-label="Country">
            {list.map((c, i) => (
              <li
                key={c.iso}
                role="option"
                aria-selected={c.iso === country.iso}
                className={`${c.iso === country.iso ? 'is-current' : ''}${i === active ? ' is-active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(c.iso);
                }}
              >
                <Flag iso={c.iso} />
                <span className="lf-ccpop__name">{c.name}</span>
                <span className="lf-ccpop__dial">+{c.dial}</span>
              </li>
            ))}
            {list.length === 0 && <li className="lf-ccpop__none">No match</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function PhoneField() {
  const { values, errors, phoneStatus, setValue, blur, editPhone, config, otpAfterForm, country } = useLeadFlow();
  const picker = config.fields.countryPicker !== false;
  const labelled = useLabelled();
  const err = errors.phone;
  const locked = config.otp.enabled && !otpAfterForm && phoneStatus !== 'editing';
  const verified = phoneStatus === 'verified';
  const cls = ['lf-field', 'lf-field--phone'];
  if (err && !locked) cls.push('is-error');
  if (verified) cls.push('is-verified');
  else if (values.phone && !err) cls.push('is-filled');
  const input = useRef<HTMLInputElement>(null);
  // With the picker, a <label> would hand every click on the field to the country button, so use a plain box that
  // sends clicks on its empty space to the number instead.
  const Box = picker ? 'div' : 'label';
  return (
    <div className="lf-fieldwrap">
      {labelled && <FieldLabel text="Mobile Number" />}
      <Box className={cls.join(' ')} onClick={picker ? (e) => e.target === e.currentTarget && input.current?.focus() : undefined}>
        {picker ? (
          <>
            <CountryPicker disabled={locked} />
            <span className="lf-ccdiv" aria-hidden="true" />
          </>
        ) : (
          <>
            <img className="lf-flag" src={assets.flag} alt="" />
            <span className="lf-cc">+91</span>
          </>
        )}
        <input
          ref={input}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={values.phone}
          placeholder={labelled ? 'Phone number' : 'Phone number *'}
          aria-label={`Phone number, ${country.length} digits`}
          readOnly={locked}
          onChange={(e) => setValue('phone', e.target.value)}
          onBlur={() => blur('phone')}
        />
        {phoneStatus === 'sending' && <Spinner />}
        {(phoneStatus === 'otp' || phoneStatus === 'verifying') && (
          <button type="button" className="lf-link lf-phone-edit" onClick={editPhone}>
            Edit
          </button>
        )}
        {verified && (
          <span className="lf-verified">
            <VerifiedTick /> VERIFIED
          </span>
        )}
      </Box>
      {err && !locked && <span className="lf-err">{err}</span>}
    </div>
  );
}

const fieldNames: Record<Field, string> = {
  phone: 'phone number',
  name: 'full name',
  email: 'email',
  qualification: 'highest qualification',
  course: 'course',
};

/** Why the CTA is disabled, in plain words. */
function submitReason(incomplete: Field[], phoneStatus: string, otpOn: boolean) {
  if (otpOn && incomplete.includes('phone')) {
    return phoneStatus === 'otp' || phoneStatus === 'verifying' ? 'Enter the OTP to continue' : 'Verify your phone number to continue';
  }
  const rest = incomplete.filter((f) => f !== 'phone').map((f) => fieldNames[f]);
  if (incomplete.includes('phone')) rest.unshift(fieldNames.phone);
  if (rest.length === 0) return '';
  const list = rest.length === 1 ? rest[0] : `${rest.slice(0, -1).join(', ')} and ${rest[rest.length - 1]}`;
  return `Add your ${list} to continue`;
}

const BackArrow = () => (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M10 3 5 8l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Step 2 (otp.step = 'after-form'): verify the number, then the lead is submitted. */
function OtpStep() {
  const { config, values, otp, otpError, phoneStatus, submitting, setOtp, editPhone, country } = useLeadFlow();
  const cta = intentCopy(config, useSurfaceIntent()).cta;
  const sending = phoneStatus === 'sending';
  const busy = sending || phoneStatus === 'verifying' || submitting;
  const ready = otp.length === config.otp.length && !otpError;
  return (
    <div className="lf-step lf-step--otp">
      <div className="lf-step__top">
        <button type="button" className="lf-back" onClick={editPhone} disabled={busy}>
          <BackArrow /> Back
        </button>
        <span className="lf-step__count">Step 2 of 2</span>
      </div>
      <div className="lf-step__head">
        <h3 className="lf-step__title">Verify your number</h3>
        <p className="lf-step__sub">
          {sending ? 'Sending a code to ' : `Enter the ${config.otp.length}-digit code sent to `}
          <b>{formatPhone(values.phone, country.dial)}</b>
          {!busy && (
            <>
              {' '}
              <button type="button" className="lf-link lf-link--u" onClick={editPhone}>
                Change
              </button>
            </>
          )}
        </p>
      </div>
      <OtpBlock showLabel={false} />
      <div className="lf-grow" />
      <div className="lf-submitwrap">
        <button type="button" className="lf-submit" disabled={!ready || busy} onClick={() => setOtp(otp)}>
          {busy && !sending ? <Spinner /> : `Verify & ${cta}`}
        </button>
      </div>
    </div>
  );
}

export function FormBody() {
  const { config, phoneStatus, canSubmit, submitting, submit, incomplete, otpAfterForm, onOtpStep, apiError } = useLeadFlow();
  const cta = intentCopy(config, useSurfaceIntent()).cta;
  const ctaTip = useTapTip();
  const otpInline = config.otp.enabled && !otpAfterForm;
  const ctaReason = submitReason(incomplete, phoneStatus, otpInline);
  const showOtp = otpInline && (phoneStatus === 'otp' || phoneStatus === 'verifying');
  const formRef = useRef<HTMLFormElement>(null);

  // Once verified, move the visitor straight on to the first empty field of the form they're using.
  useEffect(() => {
    const form = formRef.current;
    if (phoneStatus !== 'verified' || !form || otpAfterForm) return;
    const t = setTimeout(() => {
      const active = document.activeElement;
      if (active && active !== document.body && !form.contains(active)) return;
      form.querySelector<HTMLInputElement>('.lf-fields input:not([type="tel"]):placeholder-shown:not(:disabled)')?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [phoneStatus, otpAfterForm]);

  return (
    <form
      ref={formRef}
      className="lf-body"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {/* Both steps share one grid cell, so the card keeps the size of the (taller) details step. */}
      <div className="lf-steps">
      <div className={`lf-step${onOtpStep ? ' is-behind' : ''}`} aria-hidden={onOtpStep || undefined}>
      <div className="lf-fields">
        <PhoneField />
        {showOtp && <OtpBlock />}
        <TextField field="name" placeholder="Full name *" label="Full Name" hint="Full name" />
        <TextField field="email" placeholder="Email Id *" label="Email" hint="Email address" type="email" />
        <SelectField
          field="qualification"
          placeholder="Highest qualification *"
          label="Highest Qualification"
          hint="Select qualification"
          options={config.fields.qualifications}
        />
        <SelectField field="course" placeholder="Select Course *" label="Course" hint="Select course" options={config.fields.courses} />
      </div>
      <div className="lf-grow" />
      {/* Disabled CTA: dulled brand colour + a tooltip saying what's left (hover, or tap on mobile). */}
      <div
        className={`lf-submitwrap${!canSubmit && !submitting ? ' has-tip' : ''}${ctaTip.shown ? ' tip-on' : ''}`}
        data-tip={!canSubmit && !submitting ? ctaReason : undefined}
        onClick={!canSubmit && !submitting ? ctaTip.flash : undefined}
      >
        <button type="submit" className="lf-submit" disabled={!canSubmit} aria-disabled={!canSubmit}>
          {submitting || phoneStatus === 'sending' ? <Spinner /> : cta}
        </button>
        {!canSubmit && !submitting && <span className="lf-sr">{ctaReason}</span>}
      </div>
      {/* Send-OTP / submit failures (the OTP box shows its own). */}
      {apiError && !showOtp && (
        <p className="lf-api-err" role="alert">
          {apiError}
        </p>
      )}
      </div>
      {onOtpStep && <OtpStep />}
      </div>
      <p className="lf-consent">
        By submitting this form, you agree to our <a href={config.consent.termsUrl}>Terms of Service</a> &amp;{' '}
        <a href={config.consent.privacyUrl}>Privacy Policy</a> and to be contacted by us via Call/Email/WhatsApp/SMS.
      </p>
    </form>
  );
}

export function TrustFooter() {
  const { config } = useLeadFlow();
  if (!config.trust.enabled) return null;
  const custom = config.trust.style === 'custom' && config.trust.customColor ? config.trust.customColor : null;
  const trustClass = custom ? (isDark(custom) ? 'custom-dark' : 'custom-light') : (config.trust.style ?? 'tint');
  const trustStyle = custom ? ({ '--lf-trust-bg': custom } as CSSProperties) : undefined;
  return (
    <div className={`lf-trust lf-trust--${trustClass}`} style={trustStyle}>
      {config.trust.badges.map((b) => (
        <div key={b.title} className="lf-trust__item">
          <span className="lf-trust__icon">
            {b.icon in trustIcons ? trustIcons[b.icon as keyof typeof trustIcons] : <img src={b.icon} alt="" />}
          </span>
          <div>
            <b>{b.title}</b>
            <span>{b.subtitle}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** The complete form panel: header, urgency band, fields, consent and trust strip. */
export function FormPanel() {
  return (
    <div className="lf-panel">
      <FormHeader />
      <FormBody />
      <TrustFooter />
    </div>
  );
}
