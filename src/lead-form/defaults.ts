import type { LeadFormConfig } from './types';

const A = `${import.meta.env.BASE_URL}assets/`;

/** Deadline matching the design (01d 23h 12m 12s from now). */
const designDeadline = () =>
  new Date(Date.now() + ((1 * 24 + 23) * 3600 + 12 * 60 + 12) * 1000).toISOString();

export const defaultConfig: LeadFormConfig = {
  brand: {
    title: 'DY Patil University',
    subtitle: 'Get admission guidance and No-cost EMI options',
    primaryColor: '#9f1c34',
    ctaColor: '#9f1c34',
    ctaText: 'Sign Up',
  },
  banner: { enabled: true, showImage: false, image: `${A}top-image.jpg` },
  overlay: {
    desktopStyle: 'popup',
    mobileStyle: 'bottom-drawer',
    triggers: ['delay', 'leave'],
    delaySeconds: 3,
    scrollPercent: 40,
    idleSeconds: 20,
    sectionSeconds: 3,
    maxAutoOpens: 2,
    sideImage: `${A}side-image.jpg`,
    topImage: `${A}top-image.jpg`,
  },
  urgency: {
    types: [], // none pre-selected; marketing picks up to two
    refreshSeconds: 30,
    socialProof: { source: 'manual', count: 146, text: 'learners requested a callback today', avatars: `${A}avatars.png` },
    countdown: { source: 'manual', label: 'Admissions close on', deadline: designDeadline() },
    seats: { source: 'manual', percent: 82, batch: 'October Batch' },
  },
  trust: {
    enabled: true,
    style: 'tint',
    customColor: '#fff4dd',
    badges: [
      { icon: 'ugc', title: 'UGC Entitled', subtitle: 'Online degrees' },
      { icon: 'naac', title: 'NAAC A++', subtitle: 'Accredited' },
      { icon: 'emi', title: 'No-cost EMI', subtitle: 'Easy payments' },
    ],
  },
  fields: {
    countryPicker: true,
    defaultCourse: 'Online MBA in Product Management',
    qualifications: ['12th Pass', 'Diploma', 'Graduate', 'Post Graduate', 'Working Professional'],
    courses: [
      'Online MBA in Product Management',
      'Online MBA in Marketing',
      'Online MBA in Finance',
      'Online MBA in Human Resource Management',
      'Online MBA in Business Analytics',
    ],
  },
  otp: { enabled: true, step: 'with-phone', length: 4, resendSeconds: 30 },
  pageIntent: 'default',
  intents: {
    // Empty title / subtitle / button / message fall back to the Brand settings and the Success screen setting.
    default: {
      title: '',
      subtitle: '',
      cta: '',
      successText: '',
      successCta: { label: 'Continue to Application', url: '#apply' },
    },
    brochure: {
      title: 'Download the Brochure',
      subtitle: 'Curriculum, fees, faculty and placements in one PDF',
      cta: 'Get Brochure',
      successText: 'Your brochure is ready. A counsellor will also call you on {phone} to answer any questions.',
      successCta: { label: 'Download Brochure (PDF)', url: '#brochure.pdf' },
      exitTitle: 'Your brochure is one step away',
      exitText: 'Add your details and get fees, EMI and the full curriculum in one PDF.',
      exitCta: 'Continue to Get the Brochure',
    },
    apply: {
      title: 'Start Your Application',
      subtitle: 'Takes about 10 minutes. Save and finish later.',
      cta: 'Start Application',
      successText: "Your details are saved. Continue your application now, or we'll call you on {phone} to help.",
      successCta: { label: 'Continue Application', url: '#apply' },
      exitTitle: 'Your application is a minute away',
      exitText: 'Save your details now and finish the application whenever you like.',
      exitCta: 'Continue My Application',
    },
    fees: {
      title: 'See the Full Fee Structure',
      subtitle: 'Semester-wise fees, scholarships and No-cost EMI plans',
      cta: 'View Fees',
      successText: 'Here is the fee structure. A counsellor will call you on {phone} to find the best EMI plan for you.',
      successCta: { label: 'View Fee Structure', url: '#fees' },
      exitTitle: 'See the fees before you go',
      exitText: 'Get the semester-wise fee structure, scholarships and No-cost EMI plans.',
      exitCta: 'Continue to See Fees',
    },
    eligibility: {
      title: 'Check Your Eligibility',
      subtitle: 'Find out in a minute if you qualify for this program',
      cta: 'Check Eligibility',
      successText: 'A counsellor will call you on {phone} to confirm your eligibility and the documents you need.',
      exitTitle: 'Find out if you qualify',
      exitText: 'It takes a minute. A counsellor confirms your eligibility for free.',
      exitCta: 'Continue to Check Eligibility',
    },
    syllabus: {
      title: 'Get the Detailed Syllabus',
      subtitle: 'Every module, project and tool you will learn',
      cta: 'Get Syllabus',
      successText: 'Your syllabus is ready. A counsellor will call you on {phone} if you want to talk it through.',
      successCta: { label: 'Download Syllabus (PDF)', url: '#syllabus.pdf' },
      exitTitle: 'Your syllabus is one step away',
      exitText: 'Every module, project and tool, in one PDF.',
      exitCta: 'Continue to Get the Syllabus',
    },
    emi: {
      title: 'Plan Your No-cost EMI',
      subtitle: 'Get a monthly plan that fits your budget, at zero interest',
      cta: 'Get My EMI Plan',
      successText: 'A counsellor will call you on {phone} with EMI options from our lending partners.',
      exitTitle: 'Your EMI plan is a minute away',
      exitText: 'Spread the fee over easy monthly instalments at zero interest.',
      exitCta: 'Continue to My EMI Plan',
    },
    callback: {
      title: 'Talk to a Counsellor',
      subtitle: 'Free one-on-one guidance on fees, EMI and eligibility',
      cta: 'Request a Call Back',
      successText: 'A counsellor will call you on {phone} within 30 minutes (10 am to 7 pm).',
      exitTitle: 'A counsellor is one step away',
      exitText: 'A free call answers your questions on fees, EMI and eligibility. No pressure to enrol.',
      exitCta: 'Continue to Get a Call back',
    },
    leave: {
      title: 'Leaving Already?',
      subtitle: 'Take the brochure with you. It has fees, EMI and curriculum.',
      cta: 'Send Me the Brochure',
      successText: 'Your brochure is ready. A counsellor will call you on {phone} when it suits you.',
      successCta: { label: 'Download Brochure (PDF)', url: '#brochure.pdf' },
    },
    idle: {
      title: 'Need Help Deciding?',
      subtitle: 'A counsellor can answer your questions in a short free call',
      cta: 'Request a Call Back',
      successText: 'A counsellor will call you on {phone} shortly.',
    },
    return: {
      title: 'Welcome Back',
      subtitle: 'Pick up where you left off. Talk to a counsellor for free.',
      cta: 'Get Guidance',
      successText: 'A counsellor will call you on {phone} shortly.',
    },
    'tab-return': {
      title: 'Comparing Programs?',
      subtitle: 'Get a side-by-side on fees, EMI and outcomes from a counsellor',
      cta: 'Get a Comparison',
      successText: 'A counsellor will call you on {phone} with a comparison for the programs you are looking at.',
    },
  },
  consent: { termsUrl: '#terms', privacyUrl: '#privacy' },
  success: { variant: 'proceed', proceedUrl: '#apply', counsellorName: 'DY Patil', backLabel: 'Back to Website', showNextSteps: false },
  exitIntent: { enabled: true, frequency: 'always', maxShows: 2, showProgress: true },
};

export const assets = {
  flag: `${A}flag.png`,
  badge: `${A}badge-success.png`,
  hourglass: `${A}hourglass.png`,
  iconCall: `${A}icon-call.png`,
  iconApp: `${A}icon-app.png`,
  iconSeat: `${A}icon-seat.png`,
  heroDesktop: `${A}hero-desktop.jpg`,
  heroMobile: `${A}hero-mobile.jpg`,
};
