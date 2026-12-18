import { formatPhone, useLeadFlow } from './LeadFlow';
import { assets } from './defaults';
import { EXIT_DEFAULTS, intentCopy, useSurfaceIntent } from './intent';

export function ExitPanel({ onContinue, onClose }: { onContinue(): void; onClose(): void }) {
  const { config, progress, values, onOtpStep, country } = useLeadFlow();
  const copy = intentCopy(config, useSurfaceIntent());
  if (onOtpStep) return <OtpPendingExit phone={formatPhone(values.phone, country.dial)} onContinue={onContinue} onClose={onClose} />;
  // A pre-selected course alone doesn't mean the visitor has started.
  const showProgress = config.exitIntent.showProgress && progress > 0 && values.phone !== '';
  return (
    <div className="lf-panel lf-exit" role="dialog" aria-label="Before you go">
      <img className="lf-exit__icon" src={assets.hourglass} alt="" />
      <h2 className="lf-exit__title">{copy.exitTitle?.trim() || EXIT_DEFAULTS.title}</h2>
      <p className="lf-exit__text">{copy.exitText?.trim() || EXIT_DEFAULTS.text}</p>
      {showProgress && (
        <div className="lf-exit__progress" aria-label={`${progress} of 5 details done`}>
          <div className="lf-exit__fill" style={{ width: `${Math.max(20, (progress / 5) * 100)}%` }}>
            Your details
          </div>
          <span>{progress} of 5 done</span>
        </div>
      )}
      <div className="lf-exit__stats">
        <div>
          <b>Free</b>
          <span>
            one-on-one counselling
            <br />
            with an expert
          </span>
        </div>
        <div>
          <b>No-cost EMI</b>
          <span>
            So fees don't have to be
            <br />
            paid upfront
          </span>
        </div>
      </div>
      <button type="button" className="lf-black-btn" onClick={onContinue}>
        {copy.exitCta?.trim() || EXIT_DEFAULTS.cta}
      </button>
      <button type="button" className="lf-exit__dismiss" onClick={onClose}>
        No Thanks, Close
      </button>
    </div>
  );
}

/** Closing on the step-2 OTP screen: every detail is in, only the code is missing. */
function OtpPendingExit({ phone, onContinue, onClose }: { phone: string; onContinue(): void; onClose(): void }) {
  return (
    <div className="lf-panel lf-exit lf-exit--otp" role="dialog" aria-label="Your OTP is pending">
      <img className="lf-exit__icon" src={assets.hourglass} alt="" />
      <h2 className="lf-exit__title">
        You're one step away,
        <br />
        just verify your number
      </h2>
      <p className="lf-exit__text">
        Your details are filled in. Enter the OTP sent to <b>{phone}</b> to finish. If you close now, they won't be
        submitted.
      </p>
      <div className="lf-exit__progress" aria-label="Details done, OTP pending">
        <div className="lf-exit__fill" style={{ width: '76%' }}>
          Details filled
        </div>
        <span>OTP pending</span>
      </div>
      <div className="lf-exit__stats">
        <div>
          <b>Free</b>
          <span>
            one-on-one counselling
            <br />
            with an expert
          </span>
        </div>
        <div>
          <b>No-cost EMI</b>
          <span>
            So fees don't have to be
            <br />
            paid upfront
          </span>
        </div>
      </div>
      <button type="button" className="lf-black-btn" onClick={onContinue}>
        Verify OTP &amp; Finish
      </button>
      <button type="button" className="lf-exit__dismiss" onClick={onClose}>
        No Thanks, Close
      </button>
    </div>
  );
}
