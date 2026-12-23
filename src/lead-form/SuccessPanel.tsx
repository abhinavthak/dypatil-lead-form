import { useEffect, useRef } from 'react';
import { formatPhone, useLeadFlow } from './LeadFlow';
import { assets } from './defaults';
import { ArrowRight } from './icons';
import { intentCopy } from './intent';
import type { LeadIntent } from './types';

const steps = [
  { icon: assets.iconCall, title: 'Counselling call', sub: 'Talk through the course, fees and No-cost EMI options.', next: true },
  { icon: assets.iconApp, title: 'Application support', sub: 'Your counsellor helps you complete the application.', app: true },
  { icon: assets.iconSeat, title: 'Secure your seat', sub: 'Confirm your admission and start learning.' },
];

function download(url: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = url.split('/').pop() || 'download';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * `previewIntent`: show this intent's success screen with sample details (copy editing), not a real lead's.
 * `surface`: where this panel is. Only the panel on the surface the lead came from starts the automatic download, so the
 * banner and the overlay don't both download it.
 */
export function SuccessPanel({ previewIntent, onBack, surface }: { previewIntent?: LeadIntent; onBack?(): void; surface?: 'banner' | 'overlay' } = {}) {
  const { config, values, source, country } = useLeadFlow();
  // The success screen follows the intent the lead was submitted with (e.g. brochure → download button).
  const copy = intentCopy(config, previewIntent ?? source.intent);
  const sample = previewIntent !== undefined;
  const firstName = values.name.trim().split(/\s+/)[0] || (sample ? 'Priya' : 'there');
  const phone = <b>{formatPhone(values.phone || (sample ? '9876543210' : ''), values.phone ? country.dial : '91')}</b>;
  const proceed = config.success.variant === 'proceed';
  // "Wait for a callback" promises only a call, so the Default intent shows no button then.
  const button = (previewIntent ?? source.intent) === 'default' && !proceed ? undefined : copy.successCta;
  // The screen offers the application itself (Continue to Application / Proceed): the visitor completes it, not the
  // counsellor, so step 2 says so.
  const selfApply = button ? button.url === config.success.proceedUrl : proceed;
  const file = copy.successDownload;
  const started = useRef(false);
  useEffect(() => {
    if (sample || !file || started.current || (surface && surface !== source.surface)) return;
    started.current = true;
    download(file);
  }, [sample, file, surface, source.surface]);
  const backLabel = config.success.backLabel?.trim() || 'Back to Website';
  return (
    <div className="lf-panel lf-success" role="status">
      <img className="lf-success__badge" src={assets.badge} alt="" />
      <h2 className="lf-success__title">Thank you, {firstName}!</h2>
      <p className="lf-success__text">
        {copy.successText ? (
          copy.successText.split('{phone}').map((part, i) => (
            <span key={i}>
              {i > 0 && phone}
              {part}
            </span>
          ))
        ) : proceed ? (
          <>
            We've received your details. You can proceed with your application right away or wait for a counsellor to call you on {phone} for admission
            guidance.
          </>
        ) : (
          <>
            We've received your request. A {config.success.counsellorName} counsellor will call you on {phone} shortly.
          </>
        )}
      </p>
      {file && (
        <p className="lf-success__download">
          Download didn't start?{' '}
          <button type="button" className="lf-link lf-link--u" onClick={() => download(file)}>
            Download again
          </button>
        </p>
      )}
      {values.course && (
        <div className="lf-success__chip">
          <b>Course :</b> {values.course}
        </div>
      )}
      {config.success.showNextSteps === true && (
        <div className="lf-next">
          <div className="lf-next__label">What happens next</div>
          <ol>
            {steps.map((step) => {
              const s =
                step.app && selfApply
                  ? { ...step, title: 'Complete the application', sub: 'Continue online now. Your counsellor can help if you get stuck.' }
                  : step;
              return (
                <li key={s.title}>
                  <img src={s.icon} alt="" />
                  <div>
                    <div className="lf-next__title">
                      {s.title}
                      {s.next && <span className="lf-next__tag">Up Next</span>}
                    </div>
                    <div className="lf-next__sub">{s.sub}</div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {button ? (
        <a className="lf-black-btn lf-success__cta" href={button.url}>
          {button.label} <ArrowRight />
        </a>
      ) : (
        proceed && (
          <a className="lf-black-btn lf-success__cta" href={config.success.proceedUrl}>
            Continue with Application <ArrowRight />
          </a>
        )
      )}
      {/* Close the form and keep reading the page. Only in an overlay; the inline banner form is already part of the page. */}
      {onBack && (
        <button type="button" className={button || proceed ? 'lf-outline-btn lf-success__back' : 'lf-black-btn lf-success__cta'} onClick={onBack}>
          {backLabel}
        </button>
      )}
    </div>
  );
}
