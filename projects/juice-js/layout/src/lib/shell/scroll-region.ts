import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, effect, inject, input, isDevMode, signal,
  viewChild,
} from '@angular/core';

/**
 * A box that scrolls on its own, inside the one page scroll (layout README "Layout"): a named region (`label`) that scrolls on `axis`
 * (y by default), with the `data-juice-scroll` mark the layout check reads. While its content overflows it is a tab stop, so a keyboard
 * reaches it (WCAG 2.1.1); when it fits again, that goes. A template tabindex of 0 or more stays; a negative one is raised to 0 while
 * the content overflows and put back after. It is a named region only while it has a tabindex: a box that doesn't scroll would only
 * repeat the heading above it to a screen reader.
 *
 * ```html
 * <juice-scroll-region label="Spans"> …rows… </juice-scroll-region>
 * ```
 */
@Component({
  selector: 'juice-scroll-region',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    'class': 'juice-scroll-region',
    '[attr.role]': "named() ? 'region' : null",
    '[attr.aria-label]': 'named() ? label() : null',
    '[attr.data-juice-scroll]': 'axis()',
  },
  template: `<div #content class="juice-scroll-region__content"><ng-content /></div>`,
  styles: `
    .juice-scroll-region { display: block; min-inline-size: 0; min-block-size: 0; }
    .juice-scroll-region[data-juice-scroll='y'] { overflow-y: auto; }
    .juice-scroll-region[data-juice-scroll='x'] { overflow-x: auto; }
    .juice-scroll-region[data-juice-scroll='both'] { overflow: auto; }
    /* The content box grows with what it holds, so one observer sees content that gets longer (or wider) inside a box that doesn't. */
    .juice-scroll-region__content { display: flow-root; }
    .juice-scroll-region:is([data-juice-scroll='x'], [data-juice-scroll='both']) > .juice-scroll-region__content { inline-size: max-content; min-inline-size: 100%; }
    .juice-scroll-region:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
  `,
})
export class JuiceScrollRegion {
  /** Its accessible name: what scrolls here ("Spans", "Span detail"). */
  readonly label = input.required<string>();
  readonly axis = input<'y' | 'x' | 'both'>('y');

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly destroyRef = inject(DestroyRef);
  /** The template's tabindex this replaced with 0 while overflowing (null: none), to put back when it fits; undefined: untouched. */
  private replaced: string | null | undefined;
  protected readonly named = signal(false);

  constructor() {
    if (isDevMode()) {
      effect(() => { if (!this.label().trim()) throw new Error('juice-scroll-region needs a label: name what scrolls in it.'); });
    }
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.update());
      observer.observe(this.host);
      observer.observe(this.content().nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
      this.update();
    });
  }

  /** Tab stop while the content overflows on its axis, not otherwise. */
  update(): void {
    const el = this.host;
    const axis = this.axis();
    const overflows = (axis !== 'y' && el.scrollWidth > el.clientWidth + 1) || (axis !== 'x' && el.scrollHeight > el.clientHeight + 1);
    const tabindex = el.getAttribute('tabindex');
    if (overflows && this.replaced === undefined && (tabindex === null || Number(tabindex) < 0)) {
      this.replaced = tabindex;
      el.setAttribute('tabindex', '0');
    } else if (!overflows && this.replaced !== undefined) {
      if (this.replaced === null) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', this.replaced);
      this.replaced = undefined;
    }
    this.named.set(el.hasAttribute('tabindex'));
  }
}
