import { BannerForm, useLeadOverlay } from "../lead-form";
import { assets } from "../lead-form/defaults";

const features = [
  [
    "MBA + CFP® Global Certification",
    "Earn a UGC-entitled MBA and a globally recognised CFP® certification in one program.",
  ],
  [
    "Learn from industry leaders",
    "Live sessions with product leaders from top tech companies, plus case studies from PwC and HBP.",
  ],
  [
    "Built for working professionals",
    "Weekend live classes and recorded lectures so you can learn without a career break.",
  ],
  [
    "No-cost EMI",
    "Spread your fee across easy monthly instalments with zero interest.",
  ],
  [
    "Career services",
    "Resume reviews, mock interviews and placement support with 300+ hiring partners.",
  ],
  [
    "Hands-on capstone",
    "Scope, ship and scale a real AI product feature with mentor feedback.",
  ],
];

function WhyChoose({ mobile }: { mobile?: boolean }) {
  const { openForm } = useLeadOverlay();
  return (
    <section className={`pg-why${mobile ? " is-mobile" : ""}`}>
      <h2>Why Choose This Program?</h2>
      <div className="pg-why__grid">
        {features.map(([t, d]) => (
          <div key={t} className="pg-why__item">
            <span className="pg-why__dot" />
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
      <button className="pg-apply" onClick={() => openForm("apply")}>
        Apply Now
      </button>
    </section>
  );
}

const feeRows: [string, string][] = [
  ["Total program fee", "₹1,80,000"],
  ["Per semester", "₹45,000"],
  ["No-cost EMI from", "₹7,500 / month"],
];

/** Fees section: marked with data-lead-intent so the `section` trigger opens the fees form after a few seconds here. */
function FeesSection({ mobile }: { mobile?: boolean }) {
  const { openForm } = useLeadOverlay();
  return (
    <section
      className={`pg-fees${mobile ? " is-mobile" : ""}`}
      data-lead-intent="fees"
    >
      <h2>Fees &amp; Eligibility</h2>
      <p className="pg-fees__lead">
        Transparent fees, zero-interest EMI and a simple eligibility check.
      </p>
      <div className="pg-fees__table">
        {feeRows.map(([k, v]) => (
          <div key={k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <div className="pg-fees__ctas">
        <button className="pg-apply" onClick={() => openForm("fees")}>
          View Full Fee Structure
        </button>
        <button className="pg-ghost" onClick={() => openForm("emi")}>
          Calculate My EMI
        </button>
        <button className="pg-ghost" onClick={() => openForm("eligibility")}>
          Check Eligibility
        </button>
        <button className="pg-ghost" onClick={() => openForm("syllabus")}>
          Download Syllabus
        </button>
      </div>
    </section>
  );
}

/** Sticky "Talk to a counsellor" button (callback intent). */
function CallbackFab() {
  const { openForm } = useLeadOverlay();
  return (
    <div className="pg-fab-wrap">
      <button className="pg-fab" onClick={() => openForm("callback")}>
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3.2 1.8h2.4l1.2 3-1.6 1a8.4 8.4 0 0 0 4 4l1-1.6 3 1.2v2.4a1.4 1.4 0 0 1-1.5 1.4A11.8 11.8 0 0 1 1.8 3.3a1.4 1.4 0 0 1 1.4-1.5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        Talk to a Counsellor
      </button>
    </div>
  );
}

export function DesktopPage({
  hero = assets.heroDesktop,
}: {
  bannerOn?: boolean;
  hero?: string;
}) {
  const { openForm } = useLeadOverlay();
  return (
    <div className="pg-page">
      <section
        className="pg-hero-d"
        style={{
          backgroundImage: `linear-gradient(to bottom, rgba(61,7,16,0) 636px, #3d0710 670px), url(${hero})`,
        }}
      >
        {/* The hero image is a design export with a form baked in on the right; always cover it. */}
        <div className="pg-hero-d__mask" />
        <button
          className="pg-hotspot"
          style={{ left: 80, top: 573, width: 242, height: 56 }}
          onClick={() => openForm("brochure")}
          aria-label="Download Brochure"
        />
        <div className="pg-hero-d__form" id="lead-banner">
          <BannerForm />
        </div>
      </section>
      <WhyChoose />
      <FeesSection />
      <footer className="pg-foot">© D. Y. Patil University · Prototype</footer>
      <CallbackFab />
    </div>
  );
}

export function MobilePage({
  bannerOn,
  hero = assets.heroMobile,
}: {
  bannerOn: boolean;
  hero?: string;
}) {
  const { openForm } = useLeadOverlay();
  return (
    <div className="pg-page">
      <section className="pg-hero-m">
        <img src={hero} alt="India's 1st Online MBA in Product Management" />
        <button
          className="pg-hotspot"
          style={{ left: 24, top: 632, width: 326, height: 56 }}
          onClick={() => openForm("brochure")}
          aria-label="Download Brochure"
        />
        {bannerOn && (
          <div className="pg-hero-m__form" id="lead-banner">
            <BannerForm />
          </div>
        )}
      </section>
      <WhyChoose mobile />
      <FeesSection mobile />
      <footer className="pg-foot">© D. Y. Patil University · Prototype</footer>
      <CallbackFab />
    </div>
  );
}
