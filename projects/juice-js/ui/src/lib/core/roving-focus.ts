import { FocusableOption, FocusKeyManager } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import {
  DestroyRef, Directive, ElementRef, Signal, booleanAttribute, computed, contentChildren, effect, forwardRef, inject, input, linkedSignal, output,
  signal, untracked,
} from '@angular/core';

/** The arrow keys a roving group answers to. */
export type JuiceRovingOrientation = 'horizontal' | 'vertical' | 'both';

/**
 * One stop in a roving group: a radio, a tab, a segment, a page button. It carries `tabindex` (0 for the group's one stop, -1 for
 * the rest) and is skipped while `juiceRovingItemDisabled`.
 */
@Directive({
  selector: '[juiceRovingItem]',
  host: { '[attr.tabindex]': 'tabIndex()' },
})
export class JuiceRovingItem implements FocusableOption {
  /** Skipped by the arrow keys and never the tab stop. */
  readonly juiceRovingItemDisabled = input(false, { transform: booleanAttribute });
  /** A component that composes the item (a segment) reports its own disabled state here. */
  readonly disabledWhen = signal<(() => boolean) | null>(null);
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly group = inject(forwardRef(() => JuiceRovingFocus), { optional: true });
  /** 0 for the group's one tab stop, -1 for the others; 0 outside a group. */
  protected readonly tabIndex: Signal<number> = computed(() => (!this.group || this.group.stopItem() === this ? 0 : -1));

  get disabled(): boolean {
    return this.juiceRovingItemDisabled() || !!this.disabledWhen()?.();
  }

  focus(): void {
    this.element.focus();
  }

  getLabel(): string {
    return this.element.textContent?.trim() ?? '';
  }
}

/**
 * Roving focus for a composite widget (WAI-ARIA APG): the group is one tab stop; the arrow keys move between its items, Home and End
 * jump to the ends, and a typed letter finds an item by its text. Disabled items are skipped. Left and Right follow the text
 * direction (RTL). The tab stop is the current item (`activeIndex`, for example the checked radio or the selected tab), else the
 * first enabled one, and it follows the focus, so Tab comes back where the user left. `(activeChange)` reports the item the focus
 * moved to (arrows, Home, End, a letter or a click): a radio group selects it, tabs with manual activation don't.
 *
 * ```html
 * <div role="radiogroup" juiceRovingFocus orientation="vertical" [activeIndex]="checked()" (activeChange)="select($event)">
 *   @for (o of options; track o) { <span role="radio" juiceRovingItem>{{ o }}</span> }
 * </div>
 * ```
 */
@Directive({
  selector: '[juiceRovingFocus]',
  exportAs: 'juiceRovingFocus',
  host: {
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusIn($event)',
  },
})
export class JuiceRovingFocus {
  /** Which arrows move: horizontal (Left/Right), vertical (Up/Down) or both. Default horizontal. */
  readonly orientation = input<JuiceRovingOrientation>('horizontal');
  /** Whether moving past the last item comes back to the first. Default true. */
  readonly wrap = input(true, { transform: booleanAttribute });
  /** The item that holds the tab stop (the checked radio, the selected tab); -1 for the first enabled one. */
  readonly activeIndex = input(-1);
  /** The index of the item the focus moved to inside the group. */
  readonly activeChange = output<number>();
  /** A component that composes the group (the segmented control) binds the tab stop to its own state. */
  private readonly boundIndex = signal<Signal<number> | null>(null);

  /** Binds the tab stop to a signal instead of the activeIndex input (for a component that composes this directive). */
  bindActiveIndex(index: Signal<number>): void {
    this.boundIndex.set(index);
  }

  private readonly items = contentChildren(JuiceRovingItem, { descendants: true });
  private readonly dir = inject(Directionality, { optional: true });
  /** The text direction, followed live: Left and Right swap when it changes. */
  private readonly direction = signal<'ltr' | 'rtl'>(this.dir?.value === 'rtl' ? 'rtl' : 'ltr');
  private manager: FocusKeyManager<JuiceRovingItem> | null = null;

  /** The tab stop's index: the input's item when it can hold focus, else the first enabled one; then wherever the focus goes. */
  private readonly stop = linkedSignal(() => {
    const items = this.items();
    const wanted = this.boundIndex()?.() ?? this.activeIndex();
    return wanted >= 0 && wanted < items.length && !items[wanted].disabled ? wanted : items.findIndex((i) => !i.disabled);
  });
  /** @internal The item that is the tab stop. */
  readonly stopItem = computed(() => this.items()[this.stop()]);

  constructor() {
    // The key manager follows the items and options (it is not rendering state).
    const sub = this.dir?.change?.subscribe((d) => this.direction.set(d === 'rtl' ? 'rtl' : 'ltr'));
    inject(DestroyRef).onDestroy(() => sub?.unsubscribe());
    effect(() => {
      const items = this.items();
      const o = this.orientation();
      const wrap = this.wrap();
      const direction = this.direction();
      untracked(() => {
        this.manager?.destroy();
        const m = new FocusKeyManager(items).withWrap(wrap).withHomeAndEnd().withTypeAhead(200).skipPredicate((item) => item.disabled);
        m.withVerticalOrientation(o !== 'horizontal');
        m.withHorizontalOrientation(o === 'vertical' ? null : direction);
        this.manager = m;
      });
    });
    inject(DestroyRef).onDestroy(() => this.manager?.destroy());
  }

  protected onKeydown(event: KeyboardEvent): void {
    const m = this.manager;
    if (!m || event.altKey || event.ctrlKey || event.metaKey) return;
    // Keys typed in a field inside an item (a tab with an inline input) belong to that field: no arrows, no type-ahead.
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])') && !(target as Element).matches('[juiceRovingItem]')) return;
    // Start from the item that has the tab stop (or the focus), whatever the manager last saw.
    const stop = this.stop();
    if (stop >= 0 && m.activeItemIndex !== stop) m.updateActiveItem(stop);
    m.onKeydown(event); // focuses the next item; onFocusIn moves the stop and reports it
  }

  protected onFocusIn(event: FocusEvent): void {
    const items = this.items();
    const index = items.findIndex((i) => i.element === event.target || i.element.contains(event.target as Node));
    if (index < 0 || items[index].disabled || index === this.stop()) return;
    this.manager?.updateActiveItem(index);
    this.stop.set(index);
    this.activeChange.emit(index);
  }
}
