import { createContext, useContext } from 'react';
import type { IntentCopy, LeadFormConfig, LeadIntent } from './types';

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
