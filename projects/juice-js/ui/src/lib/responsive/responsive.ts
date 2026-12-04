import {
  DOCUMENT, DestroyRef, EnvironmentProviders, Injectable, InjectionToken, PLATFORM_ID, Signal, computed, effect, inject,
  makeEnvironmentProviders, signal, untracked,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { JUICE_MEDIA, JuiceViewportSize } from './breakpoints';

/** The effective pointer: decides touch sizing (44px targets, 16px inputs) or mouse sizing. */
export type JuicePointer = 'touch' | 'fine';

export interface JuiceResponsiveOptions {
  /**
   * `auto` (default): touch on a coarse primary pointer (CSS alone does this); on a hybrid device (a touch laptop, a tablet
   * with a mouse) the last input decides. `touch` or `fine` force it for the whole page (`data-pointer` on `<html>`).
   */
  pointer?: 'auto' | JuicePointer;
}

export const JUICE_RESPONSIVE_OPTIONS = new InjectionToken<JuiceResponsiveOptions>('JUICE_RESPONSIVE_OPTIONS');

/** Options for {@link JuiceResponsive}: `provideJuiceResponsive({ pointer: 'touch' })` for a kiosk. */
export function provideJuiceResponsive(options: JuiceResponsiveOptions): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: JUICE_RESPONSIVE_OPTIONS, useValue: options }]);
}

/**
 * The viewport range and the pointer, as signals, from the generated breakpoints (one source: the design tokens). Correct before
 * the first render, so a phone never paints the desktop shell first. On the server: desktop and fine, and nothing is touched.
 *
 * Hybrid devices (primary pointer fine, some pointer coarse): a touch sets `data-pointer="touch"` on `<html>`, a mouse press sets
 * it back to `fine`; a pen counts as a mouse. It changes only on an input of the other kind, so it never flickers.
 */
@Injectable({ providedIn: 'root' })
export class JuiceResponsive {
  private readonly doc = inject(DOCUMENT);
  private readonly options = inject(JUICE_RESPONSIVE_OPTIONS, { optional: true }) ?? {};
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  private readonly media = {
    mobile: this.watch(JUICE_MEDIA.mobile, false),
    tablet: this.watch(JUICE_MEDIA.tablet, false),
    wide: this.watch(JUICE_MEDIA.wide, false),
    coarse: this.watch(JUICE_MEDIA.coarse, false),
    anyCoarse: this.watch(JUICE_MEDIA.anyCoarse, false),
  };
  private readonly lastInput = signal<JuicePointer | null>(null);

  /** Below 768px. */
  readonly mobile: Signal<boolean> = this.media.mobile;
  /** 768–1023px. */
  readonly tablet: Signal<boolean> = this.media.tablet;
  /** 1024px and up. */
  readonly desktop: Signal<boolean> = computed(() => !this.media.mobile() && !this.media.tablet());
  /** 1440px and up. */
  readonly wide: Signal<boolean> = this.media.wide;
  readonly size: Signal<JuiceViewportSize> = computed(() => (this.media.mobile() ? 'mobile' : this.media.tablet() ? 'tablet' : 'desktop'));
  /** A mouse-first device that also has a touch screen. */
  readonly hybrid: Signal<boolean> = computed(() => !this.media.coarse() && this.media.anyCoarse());
  /** Touch or mouse sizing, as the page shows it now. */
  readonly pointer: Signal<JuicePointer> = computed(() => {
    const forced = this.options.pointer;
    if (forced === 'touch' || forced === 'fine') return forced;
    if (this.media.coarse()) return 'touch';
    return this.hybrid() ? (this.lastInput() ?? 'fine') : 'fine';
  });

  constructor() {
    if (!this.browser) return;
    const forced = this.options.pointer;
    const root = this.doc.documentElement;
    if (forced === 'touch' || forced === 'fine') {
      root.setAttribute('data-pointer', forced);
      this.destroyRef.onDestroy(() => root.removeAttribute('data-pointer'));
      return;
    }
    // Only the attribute this service set: cleared when the device stops being hybrid (a laptop folded into a tablet), and on destroy.
    const clear = () => {
      if (untracked(this.lastInput) === null) return;
      this.lastInput.set(null);
      root.removeAttribute('data-pointer');
    };
    effect(() => {
      if (!this.hybrid()) clear();
    });
    this.destroyRef.onDestroy(clear);
    const onPointer = (e: PointerEvent) => {
      if (!this.hybrid()) return;
      const kind: JuicePointer = e.pointerType === 'touch' ? 'touch' : 'fine';
      if (kind === (this.lastInput() ?? 'fine') && this.doc.documentElement.hasAttribute('data-pointer')) return;
      this.lastInput.set(kind);
      this.doc.documentElement.setAttribute('data-pointer', kind);
    };
    // Capture: a control that stops propagation still counts, and the attribute is set before the press is handled.
    this.doc.addEventListener('pointerdown', onPointer, { capture: true, passive: true });
    this.destroyRef.onDestroy(() => this.doc.removeEventListener('pointerdown', onPointer, { capture: true }));
  }

  private watch(query: string, fallback: boolean): Signal<boolean> {
    const value = signal(fallback);
    if (!this.browser) return value.asReadonly();
    const mql = this.doc.defaultView?.matchMedia?.(query);
    if (!mql) return value.asReadonly();
    value.set(mql.matches);
    const onChange = (e: MediaQueryListEvent) => value.set(e.matches);
    mql.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => mql.removeEventListener('change', onChange));
    return value.asReadonly();
  }
}
