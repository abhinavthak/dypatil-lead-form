import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Device, LeadApi, LeadData, LeadFormConfig, LeadSource } from './types';
import { countryOf, formatPhone as fmt, isValidPhone } from './countries';
import type { Country, CountryIso } from './countries';

export type Field = Exclude<keyof LeadData, 'dialCode'>;
export type PhoneStatus = 'editing' | 'sending' | 'otp' | 'verifying' | 'verified';

const FIELDS: Field[] = ['phone', 'name', 'email', 'qualification', 'course'];

const validators: Record<Field, (v: string, c: Country) => string | null> = {
  phone: (v, c) => (isValidPhone(v, c) ? null : 'Enter Valid Phone Number'),
  name: (v) => (/^[A-Za-z][A-Za-z .']{1,}$/.test(v.trim()) ? null : 'Enter Valid Name'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? null : 'Enter Valid Email Id'),
  qualification: (v) => (v ? null : 'Select Highest Qualification'),
  course: (v) => (v ? null : 'Select Course'),
};

/** Formats a national number with its dial code (India by default). */
export const formatPhone = (p: string, dial = '91') => fmt(p, dial);

interface LeadFlowValue {
  config: LeadFormConfig;
  api: LeadApi;
  device: Device;
  values: LeadData;
  errors: Partial<Record<Field, string>>;
  autofilled: Partial<Record<Field, boolean>>;
  phoneStatus: PhoneStatus;
  otp: string;
  otpError: boolean;
  resendIn: number;
  submitting: boolean;
  submitted: boolean;
  canSubmit: boolean;
  progress: number; // completed fields out of 5
  /** Fields still missing or invalid (phone = not yet verified when OTP is on). */
  incomplete: Field[];
  /** OTP is collected after the form is filled (step 2) rather than with the phone (step 1). */
  otpAfterForm: boolean;
  /** Step 2 is showing: the OTP screen after Sign Up. */
  onOtpStep: boolean;
  /** Country of the phone number (dial code + length rules). */
  country: Country;
  setCountry(iso: CountryIso): void;
  /** A request to the backend failed (send OTP, verify OTP, submit). Shown until the next attempt. */
  apiError: string | null;
  /** Where this lead is coming from (intent + trigger). The last surface the visitor used wins. */
  source: LeadSource;
  setSource(source: LeadSource): void;
  setValue(field: Field, value: string): void;
  blur(field: Field): void;
  setOtp(code: string): void;
  resendOtp(): void;
  editPhone(): void;
  submit(): Promise<void>;
  reset(): void;
}

const Ctx = createContext<LeadFlowValue | null>(null);

export function useLeadFlow() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useLeadFlow must be used inside <LeadFlowProvider>');
  return v;
}

const empty: LeadData = { phone: '', name: '', email: '', qualification: '', course: '' };

/** Starting values: the landing page's course is pre-selected (if it's in the list). */
const initialValues = (config: LeadFormConfig): LeadData => {
  const c = config.fields.defaultCourse;
  return { ...empty, course: c && config.fields.courses.includes(c) ? c : '' };
};

/**
 * Holds one lead's state, shared by every form surface on the page (banner + overlay),
 * so progress typed in one carries over to the other.
 */
export function LeadFlowProvider({
  config,
  device,
  api,
  onSubmitted,
  children,
}: {
  config: LeadFormConfig;
  device: Device;
  api: LeadApi;
  onSubmitted?: (lead: LeadData, source: LeadSource) => void;
  children: ReactNode;
}) {
  const [values, setValues] = useState<LeadData>(() => initialValues(config));
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [autofilled, setAutofilled] = useState<Partial<Record<Field, boolean>>>({});
  const [phoneStatus, setPhoneStatus] = useState<PhoneStatus>('editing');
  const [otp, setOtpState] = useState('');
  const [otpError, setOtpError] = useState(false);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [source, setSourceState] = useState<LeadSource>({ intent: config.pageIntent ?? 'default', trigger: 'banner', surface: 'banner' });
  const sourceRef = useRef(source);
  const setSource = useCallback((s: LeadSource) => {
    sourceRef.current = s;
    setSourceState(s);
  }, []);
  const phoneRef = useRef('');
  const [countryIso, setCountryIso] = useState<CountryIso>('IN');
  const country = countryOf(config.fields.countryPicker === false ? 'IN' : countryIso);
  const countryRef = useRef(country);
  countryRef.current = country;
  /** International number for the API, e.g. +919876543210. */
  const intl = (digits: string) => `+${countryRef.current.dial}${digits}`;
  /** Bumped on every send / edit so a late OTP response can't reopen a step the visitor left. */
  const otpReq = useRef(0);

  // Tick for the resend timer only while an OTP is pending.
  useEffect(() => {
    if (phoneStatus !== 'otp' && phoneStatus !== 'verifying') return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [phoneStatus]);

  // Config changed (e.g. a different landing page / playground edit): re-apply the pre-selected course
  // unless the visitor has already picked one themselves.
  const courseTouched = useRef(false);
  useEffect(() => {
    if (courseTouched.current) return;
    setValues((v) => ({ ...v, course: initialValues(config).course }));
  }, [config]);

  // The page's intent changed (playground): the banner follows it until the visitor opens an overlay.
  const pageIntent = config.pageIntent ?? 'default';
  useEffect(() => {
    if (sourceRef.current.surface !== 'banner' || sourceRef.current.trigger !== 'banner') return;
    const s: LeadSource = { intent: pageIntent, trigger: 'banner', surface: 'banner' };
    sourceRef.current = s;
    setSourceState(s);
  }, [pageIntent]);

  const otpOn = config.otp.enabled;
  const otpAfterForm = otpOn && config.otp.step === 'after-form';
  /** OTP collected inline with the phone (step 1). */
  const otpInline = otpOn && !otpAfterForm;
  const onOtpStep = otpAfterForm && phoneStatus !== 'editing' && !submitted;
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const errors = useMemo(() => {
    const e: Partial<Record<Field, string>> = {};
    for (const f of FIELDS) {
      const msg = validators[f](values[f], country);
      if (msg && touched[f]) e[f] = msg;
    }
    return e;
  }, [values, touched, country]);

  const isValid = (f: Field) => validators[f](values[f], country) === null;
  const phoneDone = otpInline ? phoneStatus === 'verified' : isValid('phone');
  const progress = FIELDS.filter((f) => (f === 'phone' ? phoneDone : isValid(f))).length;
  const incomplete = FIELDS.filter((f) => !(f === 'phone' ? phoneDone : isValid(f)));
  const canSubmit = progress === FIELDS.length && !submitting;

  const startOtp = useCallback(
    async (phone: string) => {
      const req = ++otpReq.current;
      setPhoneStatus('sending');
      setOtpState('');
      setOtpError(false);
      setApiError(null);
      try {
        await api.sendOtp(intl(phone));
      } catch {
        if (otpReq.current !== req) return;
        setPhoneStatus('editing');
        setApiError("We couldn't send the OTP. Check the number and try again.");
        return;
      }
      if (phoneRef.current !== phone || otpReq.current !== req) return; // number edited / went back meanwhile
      setResendAt(Date.now() + config.otp.resendSeconds * 1000);
      setNow(Date.now());
      setPhoneStatus('otp');
    },
    [api, config.otp.resendSeconds],
  );

  const prefillExisting = useCallback(
    async (phone: string) => {
      const found = await api.lookupLead(intl(phone)).catch(() => null);
      if (!found || phoneRef.current !== phone) return;
      const filled: Partial<Record<Field, boolean>> = {};
      setValues((v) => {
        const next = { ...v };
        for (const [k, val] of Object.entries(found) as [Field, string][]) {
          if (k !== 'phone' && val && !v[k]) {
            next[k] = val;
            filled[k] = true;
          }
        }
        return next;
      });
      setAutofilled((a) => ({ ...a, ...filled }));
    },
    [api],
  );

  const setValue = useCallback(
    (field: Field, raw: string) => {
      let value = raw;
      if (field === 'phone') {
        const c = countryRef.current;
        value = raw.replace(/\D/g, '').slice(0, c.length);
        phoneRef.current = value;
        setTouched((t) => ({ ...t, phone: value.length === c.length ? true : t.phone }));
        setApiError(null);
        // Saved details are only filled in after the number is verified (step-1 OTP). Without that check anyone
        // could type a number and see its owner's name and email.
        if (isValidPhone(value, c) && otpInline) startOtp(value);
      }
      if (field === 'course') courseTouched.current = true;
      setAutofilled((a) => (a[field] ? { ...a, [field]: false } : a));
      setValues((v) => ({ ...v, [field]: value }));
    },
    [otpInline, startOtp],
  );

  // Leaving an empty field shows nothing (the grey Sign Up already says the form is incomplete);
  // once something is typed, leaving the field validates its format.
  const blur = useCallback(
    (field: Field) => {
      if (!values[field]) return;
      setTouched((t) => ({ ...t, [field]: true }));
    },
    [values],
  );

  const finish = useCallback(
    async (lead: LeadData) => {
      setSubmitting(true);
      setApiError(null);
      try {
        await api.submitLead({ ...lead, dialCode: `+${countryRef.current.dial}` }, sourceRef.current);
      } catch {
        setSubmitting(false);
        setApiError("We couldn't send your details. Please try again.");
        return;
      }
      setSubmitting(false);
      setSubmitted(true);
      onSubmitted?.(lead, sourceRef.current);
    },
    [api, onSubmitted],
  );

  const setOtp = useCallback(
    async (code: string) => {
      const clean = code.replace(/\D/g, '').slice(0, config.otp.length);
      setOtpState(clean);
      setOtpError(false);
      setApiError(null);
      if (clean.length !== config.otp.length) return;
      const phone = phoneRef.current;
      setPhoneStatus('verifying');
      let ok: boolean;
      try {
        ok = await api.verifyOtp(intl(phone), clean);
      } catch {
        if (phoneRef.current !== phone) return;
        setPhoneStatus('otp');
        setApiError("We couldn't check the OTP. Please try again.");
        return;
      }
      if (phoneRef.current !== phone) return;
      if (ok) {
        setPhoneStatus('verified');
        if (otpAfterForm) finish(valuesRef.current);
        else prefillExisting(phone);
      } else {
        setPhoneStatus('otp');
        setOtpError(true);
      }
    },
    [api, config.otp.length, otpAfterForm, finish, prefillExisting],
  );

  const resendOtp = useCallback(() => startOtp(phoneRef.current), [startOtp]);

  /** New country: cancel any OTP in flight, trim the number to the new length and re-check it. */
  const setCountry = useCallback(
    (iso: CountryIso) => {
      const c = countryOf(iso);
      otpReq.current++;
      countryRef.current = c;
      setCountryIso(iso);
      setPhoneStatus('editing');
      setOtpState('');
      setOtpError(false);
      setApiError(null);
      const digits = phoneRef.current.slice(0, c.length);
      phoneRef.current = digits;
      setValues((v) => ({ ...v, phone: digits }));
      if (isValidPhone(digits, c) && otpInline) startOtp(digits);
    },
    [otpInline, startOtp],
  );

  const editPhone = useCallback(() => {
    otpReq.current++;
    setPhoneStatus('editing');
    setOtpState('');
    setOtpError(false);
  }, []);

  const submit = useCallback(async () => {
    setTouched({ phone: true, name: true, email: true, qualification: true, course: true });
    if (!canSubmit || phoneStatus === 'sending') return; // a second click while the OTP is going out does nothing
    // Step 2: verify the number before the lead goes out.
    if (otpAfterForm && phoneStatus !== 'verified') {
      await startOtp(values.phone);
      return;
    }
    await finish(values);
  }, [canSubmit, otpAfterForm, phoneStatus, startOtp, finish, values]);

  const reset = useCallback(() => {
    phoneRef.current = '';
    setCountryIso('IN');
    courseTouched.current = false;
    setValues(initialValues(config));
    setTouched({});
    setAutofilled({});
    setPhoneStatus('editing');
    setOtpState('');
    setOtpError(false);
    setApiError(null);
    setSubmitted(false);
  }, [config]);

  const value: LeadFlowValue = {
    config,
    api,
    device,
    values,
    errors,
    autofilled,
    phoneStatus,
    otp,
    otpError,
    resendIn: Math.max(0, Math.ceil((resendAt - now) / 1000)),
    submitting,
    submitted,
    canSubmit,
    incomplete,
    progress,
    otpAfterForm,
    onOtpStep,
    country,
    setCountry,
    apiError,
    source,
    setSource,
    setValue,
    blur,
    setOtp,
    resendOtp,
    editPhone,
    submit,
    reset,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
