import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { LeadFlowProvider, useLeadFlow } from './LeadFlow';
import { FormPanel } from './FormCard';
import { SuccessPanel } from './SuccessPanel';
import { ExitPanel } from './ExitPanel';
import { CloseX } from './icons';
import { bumpExitCount, getExitCount } from './exitCount';
import { IntentCtx, useSurfaceIntent } from './intent';
import { countVisit } from './visits';
import { mockApi } from './mockApi';
import type { AutoTrigger, Device, LeadApi, LeadData, LeadFormConfig, LeadIntent, LeadSource, OpenTrigger, OverlayStyle } from './types';

type View = 'form' | 'exit';
/** A screen shown on its own for editing copy (playground), without a real lead behind it. */
export type PreviewScreen = 'form' | 'success' | 'exit';

const themeVars = (c: LeadFormConfig) => {
  const cta = c.brand.ctaColor || c.brand.primaryColor;
  return {
    '--lf-primary': c.brand.primaryColor,
    '--lf-cta': cta,
    '--lf-cta-text': '#fff', // CTA text is always white
    ...(c.brand.cardColor ? { '--lf-card-bg': c.brand.cardColor } : {}),
  } as CSSProperties;
};

/** Root class for the chosen form style. */
const styleClass = (c: LeadFormConfig) => (c.brand.formStyle === 'card' ? ' lf--card' : '');

/** May the "Before you go" screen show on this close, given the configured frequency? */
const exitAllowed = ({ enabled, frequency, maxShows }: LeadFormConfig['exitIntent']) => {
  if (!enabled) return false;
  if (frequency === 'once') return getExitCount() < 1;
  if (frequency === 'limit') return getExitCount() < maxShows;
  return true;
};

/** True while the cursor is in one of the inline (banner) form's fields. */
const inBannerField = () => !!document.activeElement?.matches('.lf-card--banner input, .lf-card--banner select');

interface OverlayCtl {
  open: boolean;
  view: View;
  style: OverlayStyle;
  intent: LeadIntent;
  trigger: OpenTrigger;
  /** The screen being previewed, or null for a real form. */
  previewing: PreviewScreen | null;
  /** Open the form for a page CTA, with that CTA's intent (e.g. 'brochure'). */
  openForm(intent?: LeadIntent): void;
  /** Show one screen of an intent for editing its copy. Doesn't change the lead or count as an open. */
  preview(intent: LeadIntent, screen: PreviewScreen): void;
}

const OverlayCtx = createContext<OverlayCtl | null>(null);
export const useLeadOverlay = () => {
  const v = useContext(OverlayCtx);
  if (!v) throw new Error('useLeadOverlay must be used inside <LeadExperience>');
  return v;
};

export interface LeadExperienceProps {
  config: LeadFormConfig;
  device: Device;
  api?: LeadApi;
  /** Element that scrolls the page. Defaults to the window. */
  scrollRoot?: HTMLElement | null;
  onSubmitted?(lead: LeadData, source: LeadSource): void;
  /** Called when the visitor chooses "Continue" from exit intent and there is no overlay form. */
  onFocusBanner?(): void;
  children?: ReactNode;
}

/**
 * Wraps a page: provides the shared lead state, renders the configured overlay,
 * and wires the auto-open triggers and exit-intent detection.
 * Place <BannerForm /> anywhere inside for the inline (hero banner) form.
 * Mark a section with `data-lead-intent="fees"` to use the `section` trigger on it.
 */
export function LeadExperience(props: LeadExperienceProps) {
  return (
    <LeadFlowProvider config={props.config} device={props.device} api={props.api ?? mockApi} onSubmitted={props.onSubmitted}>
      <Controller {...props} />
    </LeadFlowProvider>
  );
}

/** Intent each auto trigger opens the form with ('section' takes it from the section). */
const triggerIntent: Record<Exclude<AutoTrigger, 'section'>, LeadIntent> = {
  load: 'default',
  delay: 'default',
  scroll: 'default',
  leave: 'leave',
  idle: 'idle',
  'tab-return': 'tab-return',
  'return-visit': 'return',
};

function Controller({ config, device, scrollRoot, onFocusBanner, children }: LeadExperienceProps) {
  const flow = useLeadFlow();
  const configured = device === 'desktop' ? config.overlay.desktopStyle : config.overlay.mobileStyle;
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('form');
  const [intent, setIntent] = useState<LeadIntent>('default');
  const [trigger, setTrigger] = useState<OpenTrigger>('cta');
  const [previewing, setPreviewing] = useState<PreviewScreen | null>(null);

  // When there is no overlay form, exit intent still needs a container.
  const style: OverlayStyle = configured !== 'none' ? configured : device === 'desktop' ? 'popup' : 'mobile-popup';
  const hasOverlayForm = configured !== 'none';

  const { setSource } = flow;
  const show = useCallback(
    (nextIntent: LeadIntent, how: OpenTrigger) => {
      setIntent(nextIntent);
      setTrigger(how);
      setSource({ intent: nextIntent, trigger: how, surface: 'overlay' });
      setPreviewing(null);
      setView('form');
      setOpen(true);
    },
    [setSource],
  );

  const preview = useCallback((nextIntent: LeadIntent, screen: PreviewScreen) => {
    setIntent(nextIntent);
    setTrigger('cta');
    setPreviewing(screen);
    setView(screen === 'exit' ? 'exit' : 'form');
    setOpen(true);
  }, []);

  const openForm = useCallback(
    (nextIntent: LeadIntent = 'default') => {
      if (!hasOverlayForm) {
        // Banner only: the banner takes this CTA's intent (its title and success screen follow it).
        setSource({ intent: nextIntent, trigger: 'cta', surface: 'banner' });
        return onFocusBanner?.();
      }
      show(nextIntent, 'cta');
    },
    [hasOverlayForm, onFocusBanner, setSource, show],
  );

  const requestClose = () => {
    if (previewing) {
      setPreviewing(null);
      return setOpen(false);
    }
    if (view === 'exit' && !flow.submitted) return; // only "No Thanks, Close" or "Continue" leave the exit screen
    if (view === 'form' && !flow.submitted) {
      // Closing on the step-2 OTP screen always shows the OTP-pending version: the lead is filled in and only
      // needs the code. It ignores the frequency setting and doesn't use up a show.
      if (flow.onOtpStep) return setView('exit');
      // The leave-intent form already was the "before you go" moment: don't ask twice.
      if (trigger !== 'leave' && exitAllowed(config.exitIntent)) {
        bumpExitCount();
        return setView('exit');
      }
    }
    setOpen(false);
  };

  const dismissExit = () => {
    setPreviewing(null);
    setOpen(false);
  };

  const continueFromExit = () => {
    if (previewing) {
      setPreviewing('form');
      return setView('form');
    }
    if (hasOverlayForm) return setView('form');
    setOpen(false);
    onFocusBanner?.();
  };

  // Long-lived listeners read the latest state through refs.
  const openRef = useRef(open);
  openRef.current = open;
  const submittedRef = useRef(flow.submitted);
  submittedRef.current = flow.submitted;
  // Has the visitor typed anything yet? (A pre-selected course doesn't count.)
  const { phone, name, email, qualification } = flow.values;
  const started = useRef(false);
  started.current = !!(phone || name || email || qualification);

  /** Auto opens this page view, and which triggers have fired (each fires at most once). */
  const autoOpens = useRef(0);
  const fired = useRef(new Set<AutoTrigger>());

  // Reset the auto-open state when placement or trigger settings change (playground). Copy edits don't reset it,
  // so a preview stays open while its text is being edited.
  const overlayKey = `${JSON.stringify(config.overlay)}|${config.banner.enabled}`;
  useEffect(() => {
    autoOpens.current = 0;
    fired.current = new Set();
    setPreviewing(null);
    setOpen(false);
  }, [overlayKey, device]);

  const fireAuto = useCallback(
    (how: AutoTrigger, nextIntent: LeadIntent) => {
      if (!hasOverlayForm || submittedRef.current || openRef.current) return;
      if (fired.current.has(how) || autoOpens.current >= config.overlay.maxAutoOpens) return;
      fired.current.add(how);
      // In the middle of the inline form: never interrupt. Started it earlier: only leave intent may open the
      // overlay (it carries their progress over); other triggers skip. CTA buttons always open it.
      if (inBannerField()) return;
      if (started.current && how !== 'leave') return;
      autoOpens.current += 1;
      show(nextIntent, how);
    },
    [hasOverlayForm, config.overlay.maxAutoOpens, show],
  );

  // Auto-open triggers.
  useEffect(() => {
    if (!hasOverlayForm) return;
    const o = config.overlay;
    const on = (t: AutoTrigger) => o.triggers.includes(t);
    const scrollEl = scrollRoot ?? document.documentElement;
    const scrollTarget: HTMLElement | Window = scrollRoot ?? window;
    const cleanups: (() => void)[] = [];
    const listen = (target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions) => {
      target.addEventListener(type, fn, opts);
      cleanups.push(() => target.removeEventListener(type, fn, opts));
    };
    const timeout = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      cleanups.push(() => window.clearTimeout(id));
      return id;
    };
    const mountedAt = Date.now();

    // Page-level timing triggers open with the page's own intent (e.g. `fees` from a fees ad).
    const page = config.pageIntent ?? triggerIntent.load;
    if (on('load')) fireAuto('load', page);
    if (on('delay')) timeout(() => fireAuto('delay', page), o.delaySeconds * 1000);

    if (on('scroll')) {
      listen(
        scrollTarget,
        'scroll',
        () => {
          const max = scrollEl.scrollHeight - scrollEl.clientHeight;
          if (max > 0 && (scrollEl.scrollTop / max) * 100 >= o.scrollPercent) fireAuto('scroll', page);
        },
        { passive: true },
      );
    }

    if (on('leave')) {
      // Ignore the first few seconds: a cursor crossing the top edge right after landing isn't leaving.
      const settled = () => Date.now() - mountedAt > 4000;
      if (device === 'desktop') {
        // The cursor leaves the page through its top edge, towards the tabs, address bar or close button.
        if (scrollRoot) {
          listen(scrollRoot, 'mouseleave', (e) => {
            const top = scrollRoot.getBoundingClientRect().top;
            if (settled() && (e as MouseEvent).clientY <= top + 4) fireAuto('leave', triggerIntent.leave);
          });
        } else {
          listen(document, 'mouseout', (e) => {
            const m = e as MouseEvent;
            if (settled() && !m.relatedTarget && m.clientY <= 0) fireAuto('leave', triggerIntent.leave);
          });
        }
      } else {
        // Phones have no cursor: a fast flick back up the page (towards the address bar) after reading a while.
        let lastY = scrollEl.scrollTop;
        let lastT = Date.now();
        listen(
          scrollTarget,
          'scroll',
          () => {
            const y = scrollEl.scrollTop;
            const t = Date.now();
            const speed = (lastY - y) / Math.max(1, t - lastT); // px/ms, upwards
            if (settled() && lastY > scrollEl.clientHeight && speed > 2.5) fireAuto('leave', triggerIntent.leave);
            lastY = y;
            lastT = t;
          },
          { passive: true },
        );
      }
    }

    if (on('idle')) {
      let id = 0;
      const arm = () => {
        window.clearTimeout(id);
        id = window.setTimeout(() => fireAuto('idle', triggerIntent.idle), o.idleSeconds * 1000);
      };
      arm();
      cleanups.push(() => window.clearTimeout(id));
      for (const type of ['mousemove', 'keydown', 'touchstart', 'wheel']) listen(document, type, arm, { passive: true });
      listen(scrollTarget, 'scroll', arm, { passive: true });
    }

    if (on('section')) {
      const timers = new Map<Element, number>();
      const io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            const el = en.target as HTMLElement;
            if (en.isIntersecting) {
              const id = window.setTimeout(() => fireAuto('section', (el.dataset.leadIntent as LeadIntent) || 'default'), o.sectionSeconds * 1000);
              timers.set(el, id);
            } else {
              window.clearTimeout(timers.get(el));
              timers.delete(el);
            }
          }
        },
        { root: scrollRoot ?? null, threshold: 0.5 },
      );
      scrollEl.querySelectorAll('[data-lead-intent]').forEach((el) => io.observe(el));
      cleanups.push(() => {
        io.disconnect();
        timers.forEach((id) => window.clearTimeout(id));
      });
    }

    if (on('tab-return')) {
      let hiddenAt = 0;
      listen(document, 'visibilitychange', () => {
        if (document.hidden) hiddenAt = Date.now();
        // Away for at least 3 s: they looked at something else (often another college) and came back.
        else if (hiddenAt && Date.now() - hiddenAt >= 3000) fireAuto('tab-return', triggerIntent['tab-return']);
      });
    }

    if (on('return-visit') && countVisit() >= 2) timeout(() => fireAuto('return-visit', triggerIntent['return-visit']), 1500);

    return () => cleanups.forEach((c) => c());
  }, [config.overlay, config.pageIntent, hasOverlayForm, scrollRoot, device, fireAuto]);

  const ctl: OverlayCtl = { open, view, style, intent, trigger, previewing, openForm, preview };

  return (
    <OverlayCtx.Provider value={ctl}>
      {children}
      {open && (
        <IntentCtx.Provider value={intent}>
          <Overlay style={style} view={view} previewing={previewing} onClose={requestClose} onContinue={continueFromExit} onDismiss={dismissExit} />
        </IntentCtx.Provider>
      )}
    </OverlayCtx.Provider>
  );
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Fade a box in whenever `key` changes after the first render: a panel swap (form → success) that changes the box's
 * size then reads as a transition instead of a jump. */
function useSwapFade(ref: React.RefObject<HTMLElement | null>, key: string, from: Keyframe) {
  const first = useRef(true);
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (reducedMotion()) return;
    ref.current?.animate?.([from, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Inline form for the hero banner. */
export function BannerForm() {
  const { submitted, config, source, setSource } = useLeadFlow();
  const overlayOpen = useLeadOverlay().open;
  // Keep the card at least as tall as the form was, so the page under it doesn't jump when it turns into the success screen.
  const box = useRef<HTMLDivElement>(null);
  const formHeight = useRef(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!submitted) {
      el.style.minHeight = '';
      formHeight.current = el.offsetHeight; // re-measured every render: the OTP row changes it
    } else if (formHeight.current) el.style.minHeight = `${formHeight.current}px`;
  });
  const col = useRef<HTMLDivElement>(null);
  useSwapFade(col, submitted ? 'success' : 'form', { opacity: 0, transform: 'translateY(6px)' });
  if (!config.banner.enabled) return null;
  // The banner shows a CTA's intent only when that CTA sent the visitor here (no overlay); otherwise default copy.
  const pageIntent = config.pageIntent ?? 'default';
  const intent = source.surface === 'banner' ? source.intent : pageIntent;
  // Like the overlays, the promo image only shows with the form (not on the success screen).
  const image = config.banner.showImage && config.banner.image && !submitted ? config.banner.image : null;
  return (
    <div
      ref={box}
      className={`lf lf-card lf-card--banner${image ? ' has-image' : ''}${styleClass(config)}`}
      style={themeVars(config)}
      // Typing here after using the overlay: the lead now comes from the banner.
      onFocusCapture={() =>
        !overlayOpen && source.surface !== 'banner' && !submitted && setSource({ intent: pageIntent, trigger: 'banner', surface: 'banner' })
      }
    >
      <IntentCtx.Provider value={intent}>
        <div className="lf-card__col" ref={col}>
          {image && <img className="lf-top-img" src={image} alt="" />}
          {submitted ? <SuccessPanel surface="banner" /> : <FormPanel />}
        </div>
      </IntentCtx.Provider>
    </div>
  );
}

/** Tallest height each overlay style has reached (see Overlay). */
const shellHeights = new Map<OverlayStyle, number>();

function Overlay({
  style,
  view,
  previewing,
  onClose,
  onContinue,
  onDismiss,
}: {
  style: OverlayStyle;
  view: View;
  previewing: PreviewScreen | null;
  onClose(): void;
  onContinue(): void;
  onDismiss(): void;
}) {
  const { submitted, config } = useLeadFlow();
  const intent = useSurfaceIntent();
  const shell = style.startsWith('sidebar') ? 'sidebar' : style.startsWith('bottom-drawer') ? 'drawer' : 'popup';
  const screen: PreviewScreen = previewing ?? (submitted ? 'success' : view);
  // Success and exit screens drop the top promo image (as in the designs). The side image stays on every screen, so
  // the popup keeps its width.
  const showForm = screen === 'form';
  const image = style === 'popup-side-image' ? 'side' : showForm && style.endsWith('top-image') ? 'top' : null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isExit = screen === 'exit';
  const shellRef = useRef<HTMLDivElement>(null);
  useSwapFade(shellRef, screen, { opacity: 0, transform: shell === 'drawer' ? 'translateY(10px)' : 'scale(0.97)' });
  // Same size at every stage (form, OTP, success, exit): the box never shrinks below the tallest stage it has shown for
  // this style, remembered across opens. Shorter screens are centred in it. The sidebar is always full height.
  useLayoutEffect(() => {
    const el = shellRef.current;
    if (!el || shell === 'sidebar') return;
    el.style.minHeight = '';
    const h = Math.max(shellHeights.get(style) ?? 0, el.offsetHeight);
    shellHeights.set(style, h);
    el.style.minHeight = `min(${h}px, 100%)`;
  });
  return (
    <div className={`lf lf-overlay lf-overlay--${shell}${styleClass(config)}`} style={themeVars(config)}>
      <div className="lf-backdrop" onClick={onClose} />
      <div
        ref={shellRef}
        className={`lf-shell lf-shell--${shell}${image === 'side' ? ' has-side' : ''}${isExit ? ' is-exit' : ''}${screen === 'success' ? ' is-success' : ''}`}
        role="dialog"
        aria-modal="true"
      >
        {/* The real exit screen has no ✕ (only its two buttons leave it); a preview can always be closed. */}
        {(!isExit || previewing) && (
          <button type="button" className={`lf-close${image === 'top' ? ' lf-close--light' : ''}`} aria-label="Close" onClick={onClose}>
            <CloseX size={shell === 'drawer' ? 12 : 10} />
          </button>
        )}
        {image === 'side' && <img className="lf-side-img" src={config.overlay.sideImage} alt="" />}
        <div className="lf-shell__main">
          {image === 'top' && <img className="lf-top-img" src={config.overlay.topImage} alt="" />}
          {screen === 'success' ? (
            <SuccessPanel previewIntent={previewing ? intent : undefined} onBack={onDismiss} surface="overlay" />
          ) : isExit ? (
            <ExitPanel onContinue={onContinue} onClose={onDismiss} />
          ) : (
            <FormPanel />
          )}
        </div>
      </div>
    </div>
  );
}
