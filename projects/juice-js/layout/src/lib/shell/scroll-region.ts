import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, effect, inject, input, isDevMode, signal,
  viewChild,
} from '@angular/core';

/**
 * A box that scrolls on its own, inside the one page scroll (layout README "Layout"): a named region (`label`) that scrolls on `axis`
 * (y by default), with the `data-juice-scroll` mark the layout check reads. While its content overflows it is a tab stop, so a keyboard
 * reaches it (WCAG 2.1.1); when it fits again, that goes. A tabindex the template set stays. It is a named region only while it is a tab
 * stop: a box that doesn't scroll would only repeat the heading above it to a screen reader.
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
  /** Whether this added the tab stop (so it may take it away). */
  private ownTabStop = false;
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
    if (overflows && !el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '0'); this.ownTabStop = true; }
    else if (!overflows && this.ownTabStop) { el.removeAttribute('tabindex'); this.ownTabStop = false; }
    this.named.set(el.hasAttribute('tabindex'));
  }
}
