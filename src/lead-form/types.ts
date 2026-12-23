export type Device = 'desktop' | 'mobile';

/** Where the overlay form appears. `none` = only the banner (inline) form. */
export type OverlayStyle =
  | 'none'
  | 'popup'
  | 'popup-side-image'
  | 'popup-top-image'
  | 'sidebar'
  | 'sidebar-top-image'
  | 'bottom-drawer'
  | 'bottom-drawer-top-image'
  | 'mobile-popup';

export type OtpStep = 'with-phone' | 'after-form';

export type FormStyle = 'default' | 'card';

/**
 * What makes the overlay open by itself. Any number can be on; the first to fire opens the form.
 * - load / delay / scroll: page-level timing.
 * - leave: the visitor looks like they're leaving (desktop: cursor heads for the tab bar; mobile: fast scroll back up).
 * - idle: no mouse, key, touch or scroll for N seconds.
 * - section: a marked section (e.g. fees) stays on screen for N seconds; the section names the intent.
 * - tab-return: the visitor switches away to another tab and comes back.
 * - return-visit: second or later browser session on the site.
 */
export type AutoTrigger = 'load' | 'delay' | 'scroll' | 'leave' | 'idle' | 'section' | 'tab-return' | 'return-visit';

/** How the overlay opened: one of the auto triggers, or a CTA click. */
export type OpenTrigger = AutoTrigger | 'cta';

/**
 * What the visitor wants. Sets the form's copy and the success screen, and is sent with the lead.
 * Click intents come from page CTAs; the others belong to auto triggers.
 */
export type LeadIntent =
  | 'default'
  | 'brochure'
  | 'apply'
  | 'fees'
  | 'eligibility'
  | 'syllabus'
  | 'emi'
  | 'callback'
  | 'leave'
  | 'idle'
  | 'return'
  | 'tab-return';

export interface IntentCopy {
  title: string;
  subtitle: string;
  /** Submit button label. */
  cta: string;
  /** Success screen line. `{phone}` is replaced by the visitor's number. */
  successText: string;
  /** Success screen button, e.g. the brochure download. Without one, the success variant's default applies. */
  successCta?: { label: string; url: string };
  /** File downloaded automatically when the lead is submitted (e.g. the brochure). The success screen offers it again. */
  successDownload?: string;
  /** "Before you go" screen (closing the form unsubmitted). Empty = the standard exit copy. */
  exitTitle?: string;
  exitText?: string;
  exitCta?: string;
}

/** Where the lead came from, sent with it to the CRM. */
export interface LeadSource {
  intent: LeadIntent;
  trigger: OpenTrigger | 'banner';
  surface: 'banner' | 'overlay';
}

/** How often the exit screen may show: every close, once per browser session, or up to `maxShows` per session. */
export type ExitFrequency = 'always' | 'once' | 'limit';

export type UrgencyElement = 'social-proof' | 'countdown' | 'seats';
export type UrgencySource = 'manual' | 'live';
/** At most this many urgency elements can be shown at once. */
export const MAX_URGENCY = 2;

/** Live urgency values returned by the API. Only the field for the requested type is needed. */
export interface UrgencyLive {
  count?: number;
  deadline?: string;
  percent?: number;
  batch?: string;
}

export type TrustStyle = 'tint' | 'grey' | 'white' | 'brand' | 'custom';

export interface TrustBadge {
  /** Built-in icon ('ugc' | 'naac' | 'emi') or an image URL. */
  icon: string;
  title: string;
  subtitle: string;
}

export interface LeadFormConfig {
  brand: {
    title: string;
    subtitle: string;
    primaryColor: string;
    /** Sign Up button colour. Falls back to `primaryColor`. Text colour is picked automatically. */
    ctaColor?: string;
    /** Submit button label. */
    ctaText: string;
    /**
     * `default` (the default form): placeholders inside bordered fields, centred header.
     * `card`: labels above filled fields, left-aligned title in the primary colour; the inline form is a tinted card
     * with two rounded corners, and the popup's side image sits inside as a rounded card.
     */
    formStyle?: FormStyle;
    /** Inline card background in the `card` style. Default: a light tint of the primary colour. */
    cardColor?: string;
  };
  banner: {
    /** Show the inline form inside the hero banner. */
    enabled: boolean;
    /** Promo image across the top of the banner form card. */
    showImage: boolean;
    image: string;
  };
  overlay: {
    desktopStyle: OverlayStyle;
    mobileStyle: OverlayStyle;
    /** Auto-open triggers (empty = only on CTA click). */
    triggers: AutoTrigger[];
    delaySeconds: number;
    scrollPercent: number;
    idleSeconds: number;
    /** How long a marked section must stay on screen. */
    sectionSeconds: number;
    /** Most automatic opens per page view (CTA clicks are not counted). */
    maxAutoOpens: number;
    sideImage: string;
    topImage: string;
  };
  urgency: {
    /** Up to two urgency elements shown together (empty = none). */
    types: UrgencyElement[];
    /** How often real-time values refresh. */
    refreshSeconds: number;
    /** Each element: `manual` values, or `live` from the API (manual values are the fallback). */
    socialProof: { source: UrgencySource; count: number; text: string; avatars: string };
    countdown: { source: UrgencySource; label: string; deadline: string /* ISO */ };
    seats: { source: UrgencySource; percent: number; batch: string };
  };
  trust: {
    enabled: boolean;
    style: TrustStyle;
    /** Background used when `style` is 'custom'. Text and icon colours adapt to it. */
    customColor?: string;
    badges: TrustBadge[];
  };
  fields: {
    qualifications: string[];
    courses: string[];
    /** Course pre-selected for this landing page ('' = none). The visitor can still change it. */
    defaultCourse: string;
    /** Country code dropdown on the phone field (India first). Off = India (+91) only. Default on. */
    countryPicker?: boolean;
  };
  otp: {
    enabled: boolean;
    /**
     * When the OTP is collected:
     * - `with-phone` (step 1): sent as soon as a valid number is typed; other fields unlock after verifying.
     * - `after-form` (step 2): visitor fills every field first; Sign Up sends the OTP and the lead is
     *   submitted once it's verified.
     */
    step?: OtpStep;
    length: number;
    resendSeconds: number;
  };
  /** Copy per intent. Missing intents use `default`, which falls back to `brand`. */
  intents: Partial<Record<LeadIntent, IntentCopy>>;
  /**
   * The page's own intent, e.g. from the ad or link that brought the visitor (`?intent=fees`, see `intentFromUrl`).
   * The banner form and the page-level triggers (load, delay, scroll) use it. Default 'default'.
   */
  pageIntent?: LeadIntent;
  consent: { termsUrl: string; privacyUrl: string };
  success: {
    /** `proceed` shows the "Proceed with My Application" CTA, `callback` only promises a call. */
    variant: 'proceed' | 'callback';
    proceedUrl: string;
    counsellorName: string;
    /** "Wait for a callback": label of the button that closes the overlay and returns to the page. Default "Back to Website". */
    backLabel?: string;
    /** Show the 3-step "What happens next" block. Default off. */
    showNextSteps?: boolean;
  };
  exitIntent: {
    /** Show the "Before you go" screen when someone tries to close the form overlay (✕, outside click, Esc). */
    enabled: boolean;
    frequency: ExitFrequency;
    /** Times per browser session, used when `frequency` is 'limit'. */
    maxShows: number;
    /** Show "1 of 5 done" progress when the visitor has started filling the form. */
    showProgress: boolean;
  };
}

export interface LeadData {
  /** National number, digits only. */
  phone: string;
  /** Country dial code with "+", e.g. "+91". Set when the lead is submitted. */
  dialCode?: string;
  name: string;
  email: string;
  qualification: string;
  course: string;
}

/** Phone numbers passed to these calls are international, e.g. "+919876543210". */
export interface LeadApi {
  sendOtp(phone: string): Promise<void>;
  verifyOtp(phone: string, code: string): Promise<boolean>;
  /** Returns saved details when the phone belongs to an existing lead. */
  lookupLead(phone: string): Promise<Partial<LeadData> | null>;
  submitLead(lead: LeadData, source: LeadSource): Promise<void>;
  /** Real-time urgency data (callbacks today, admission deadline, seats filled). */
  getUrgency(type: UrgencyElement): Promise<UrgencyLive>;
}
