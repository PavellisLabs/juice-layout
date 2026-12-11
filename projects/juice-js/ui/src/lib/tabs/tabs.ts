import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, afterRenderEffect, computed, contentChildren,
  forwardRef, inject, input, model, signal, viewChild, viewChildren,
} from '@angular/core';
import { JuiceRovingFocus, JuiceRovingItem } from '../core/roving-focus';
import { nextId } from '../core/style-loader';

/** One tab's panel. Its content is the consumer's to render lazily (`@if`). */
@Component({
  selector: 'juice-tab',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-content />',
  host: {
    role: 'tabpanel',
    tabindex: '0',
    '[id]': 'panelId',
    '[attr.aria-labelledby]': 'tabId',
    '[hidden]': '!selected()',
  },
})
export class JuiceTab {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  readonly panelId = nextId('juice-tabpanel');
  readonly tabId = nextId('juice-tab');
  private readonly tabs = inject(forwardRef(() => JuiceTabs));
  protected readonly selected = computed(() => this.tabs.current() === this.value());
}

/**
 * Tabs (WAI-ARIA, manual activation: the arrows move the focus; Enter, Space or a click selects). `selected` is the tab's value,
 * the first tab when null. The list scrolls sideways when it doesn't fit, without a scrollbar: an edge fades where more tabs are hidden,
 * and the selected or focused tab scrolls into view.
 *
 * ```html
 * <juice-tabs label="Service" [(selected)]="tab">
 *   <juice-tab value="overview" label="Overview">…</juice-tab>
 * </juice-tabs>
 * ```
 */
@Component({
  selector: 'juice-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceRovingFocus, JuiceRovingItem],
  template: `
    <div #list class="juice-tabs__list" role="tablist" data-juice-scroll="x" [attr.aria-label]="label()" juiceRovingFocus [activeIndex]="index()"
      [class.juice-tabs__list--more-start]="more().start" [class.juice-tabs__list--more-end]="more().end" (scroll)="measure()" (focusin)="reveal($event)">
      @for (tab of tabs(); track tab.value(); let i = $index) {
        <button #tab type="button" role="tab" class="juice-tabs__tab" juiceRovingItem [id]="tab.tabId"
          [attr.aria-selected]="i === index()" [attr.aria-controls]="tab.panelId" (click)="selected.set(tab.value())">{{ tab.label() }}</button>
      }
    </div>
    <ng-content />
  `,
  styles: `
    juice-tabs { display: block; min-width: 0; }
    /* The content starts as far below the tab bar as a page's first card below its header; a first child's own top margin would add to it. */
    juice-tab:not([hidden]) { display: block; padding-block-start: var(--juice-tabs-panel-gap); }
    juice-tab > :first-child { margin-block-start: 0; }
    .juice-tabs__list {
      display: flex; overflow-x: auto; scrollbar-width: none; border-block-end: 1px solid var(--juice-tabs-border);
      /* A tab scrolled into view lands clear of the edge fade. */
      scroll-padding-inline: 2rem;
    }
    .juice-tabs__list::-webkit-scrollbar { display: none; }
    .juice-tabs__list--more-start { mask-image: linear-gradient(to right, transparent, #000 2rem); }
    .juice-tabs__list--more-end { mask-image: linear-gradient(to left, transparent, #000 2rem); }
    .juice-tabs__list--more-start.juice-tabs__list--more-end {
      mask-image: linear-gradient(to right, transparent, #000 2rem, #000 calc(100% - 2rem), transparent);
    }
    [dir='rtl'] .juice-tabs__list--more-start, [dir='rtl'] .juice-tabs__list--more-end { mask-image: none; }
    .juice-tabs__tab {
      flex: none; min-block-size: var(--juice-tabs-height); padding-inline: var(--juice-tabs-padding-x); border: 0; background: none;
      color: var(--juice-tabs-fg); font: inherit; font-size: var(--juice-tabs-font-size); font-weight: var(--juice-tabs-font-weight);
      white-space: nowrap; cursor: pointer;
    }
    .juice-tabs__tab:hover { background: var(--juice-tabs-hover-bg); }
    .juice-tabs__tab:focus-visible { outline: 2px solid var(--juice-tabs-focus-ring); outline-offset: -2px; }
    .juice-tabs__tab[aria-selected='true'] { color: var(--juice-tabs-selected-fg); box-shadow: inset 0 -2px var(--juice-tabs-indicator); }
    @media (forced-colors: active) { .juice-tabs__tab[aria-selected='true'] { border-block-end: 2px solid Highlight; } }
  `,
})
export class JuiceTabs {
  readonly label = input.required<string>();
  readonly selected = model<string | null>(null);

  protected readonly tabs = contentChildren(JuiceTab);
  protected readonly index = computed(() => Math.max(0, this.tabs().findIndex((t) => t.value() === this.selected())));
  /** @internal */
  readonly current = computed(() => this.tabs()[this.index()]?.value() ?? null);
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('tab');
  private readonly destroyRef = inject(DestroyRef);
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  /** Whether tabs are hidden past each edge. */
  protected readonly more = signal({ start: false, end: false }, { equal: (a, b) => a.start === b.start && a.end === b.end });

  constructor() {
    afterRenderEffect({
      write: () => {
        this.buttons()[this.index()]?.nativeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        this.measure(); // tabs added or removed change what is hidden
      },
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(this.list().nativeElement);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** The focused tab (the arrow keys move the focus, not the selection) scrolls into view too. */
  protected reveal(event: FocusEvent): void {
    (event.target as HTMLElement).scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  protected measure(): void {
    const el = this.list().nativeElement;
    this.more.set({ start: el.scrollLeft > 1, end: el.scrollLeft + el.clientWidth < el.scrollWidth - 1 });
  }
}
