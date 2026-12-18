import { createContext, useContext } from 'react';
import type { IntentCopy, LeadFormConfig, LeadIntent } from './types';

export const INTENT_IDS: LeadIntent[] = [
  'default', 'brochure', 'apply', 'fees', 'eligibility', 'syllabus', 'emi', 'callback', 'leave', 'idle', 'return', 'tab-return',
];

/** Standard "Before you go" copy, used when an intent sets none. */
export const EXIT_DEFAULTS = {
  title: 'Before you go, your degree is a minute away',
  text: 'A quick call can answer your questions on fees, EMI and eligibility. No pressure to enrol.',
  cta: 'Continue to Get a Call back',
};

/**
 * Reads the page's intent from the URL, e.g. an ad links to `…/mba-product-management?intent=fees`.
 * Unknown or missing values give 'default'.
 */
export function intentFromUrl(search = typeof location !== 'undefined' ? location.search : '', param = 'intent'): LeadIntent {
  const v = new URLSearchParams(search).get(param) as LeadIntent | null;
  return v && INTENT_IDS.includes(v) ? v : 'default';
}

/** The intent of the form surface being rendered (the overlay's intent, or 'default' for the banner). */
export const IntentCtx = createContext<LeadIntent>('default');
export const useSurfaceIntent = () => useContext(IntentCtx);

/** Copy for an intent: its own entry, else `default`, else the brand title / subtitle / CTA. */
export function intentCopy(config: LeadFormConfig, intent: LeadIntent): IntentCopy {
  const base: IntentCopy = {
    title: config.brand.title,
    subtitle: config.brand.subtitle,
    cta: config.brand.ctaText?.trim() || 'Sign Up',
    successText: '',
  };
  const own = config.intents?.[intent] ?? config.intents?.default;
  if (!own) return base;
  return {
    ...base,
    ...own,
    title: own.title || base.title,
    subtitle: own.subtitle || base.subtitle,
    cta: own.cta?.trim() || base.cta,
  };
}
