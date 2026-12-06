import {
  ChangeDetectionStrategy, Component, Directive, ElementRef, ViewEncapsulation, booleanAttribute, computed, contentChildren, forwardRef, inject,
  input, model, signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { JuiceRovingFocus, JuiceRovingItem } from '../core/roving-focus';
import { loadStyles } from '../core/style-loader';

const SEGMENTED_STYLES = `
  juice-segmented {
    box-sizing: border-box;
    display: inline-flex;
    flex-wrap: wrap;
    max-width: 100%;
    gap: var(--juice-segmented-gap);
    padding: var(--juice-segmented-padding);
    border: 1px solid var(--juice-segmented-border);
    border-radius: var(--juice-segmented-radius);
    background: var(--juice-segmented-bg);
    font-family: var(--juice-font-sans);
  }
  [juiceSegment] {
    box-sizing: border-box;
    position: relative;
    display: inline-flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: var(--juice-space-2);
    min-width: 0;
    min-height: calc(var(--juice-segmented-height) - 2 * var(--juice-segmented-padding) - 2px);
    padding: var(--juice-space-1) var(--juice-segmented-padding-x);
    border: 0;
    border-radius: var(--juice-segmented-item-radius);
    background: transparent;
    color: var(--juice-segmented-label-fg);
    font: inherit;
    font-size: var(--juice-segmented-font-size);
    font-weight: var(--juice-segmented-font-weight);
    line-height: 1.25;
    text-align: center;
    overflow-wrap: break-word;
    cursor: pointer;
    transition: background-color var(--juice-segmented-duration) var(--juice-segmented-ease), color var(--juice-segmented-duration) var(--juice-segmented-ease);
  }
  [juiceSegment]:where(:not([aria-disabled='true'])):hover { background: var(--juice-segmented-hover-bg); }
  [juiceSegment]:where(:not([aria-disabled='true'])):active { background: var(--juice-segmented-active-bg); }
  [juiceSegment][aria-checked='true'] { background: var(--juice-segmented-checked-bg); color: var(--juice-segmented-checked-fg); }
  [juiceSegment][aria-checked='true']:where(:not([aria-disabled='true'])):hover { background: var(--juice-segmented-checked-hover-bg); }
  [juiceSegment][aria-checked='true']:where(:not([aria-disabled='true'])):active { background: var(--juice-segmented-checked-active-bg); }
  [juiceSegment]:focus-visible { outline: 2px solid var(--juice-segmented-focus-ring); outline-offset: 1px; z-index: 1; }
  [juiceSegment][aria-disabled='true'] { color: var(--juice-segmented-label-disabled-fg); cursor: not-allowed; }
  [juiceSegment][aria-disabled='true'][aria-checked='true'] {
    background: var(--juice-segmented-disabled-checked-bg); color: var(--juice-segmented-disabled-checked-fg);
  }
  /* Short segments still offer --juice-target-size (24px with a mouse, 44px with touch). */
  [juiceSegment]::after {
    content: ''; position: absolute; top: 50%; left: 50%;
    width: max(100%, var(--juice-target-size)); height: max(100%, var(--juice-target-size)); transform: translate(-50%, -50%);
  }
  @media (prefers-reduced-motion: reduce) { [juiceSegment] { transition: none; } }
  @media (forced-colors: active) {
    [juiceSegment][aria-checked='true'] { outline: 2px solid Highlight; outline-offset: -2px; }
  }
`;

@Component({ selector: 'juice-segmented-styles', template: '', styles: SEGMENTED_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceSegmentedStyles {}

/** One segment: a button with a `value`. Inside a `<juice-segmented>` it is a radio of that group. */
@Directive({
  selector: 'button[juiceSegment]',
  hostDirectives: [JuiceRovingItem],
  host: {
    type: 'button',
    role: 'radio',
    '[attr.aria-checked]': 'checked()',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '(click)': 'select()',
  },
})
export class JuiceSegment {
  /** Not `input.required`: a segment from an `@for` gets its value after earlier segments have read the group's (#94); unset, it matches nothing. */
  readonly value = input<string>();
  /** Not selectable; skipped by the arrow keys. */
  readonly disabled = input(false, { transform: booleanAttribute });
  private readonly group = inject(forwardRef(() => JuiceSegmented), { optional: true });
  readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  protected readonly checked = computed(() => this.group?.value() === this.value());
  protected readonly isDisabled = computed(() => this.disabled() || !!this.group?.isDisabled());

  constructor() {
    inject(JuiceRovingItem, { self: true }).disabledWhen.set(() => this.isDisabled());
  }

  protected select(): void {
    const value = this.value();
    if (!this.isDisabled() && value !== undefined) this.group?.choose(value);
  }
}

/**
 * A segmented control: one value from two to five short options, shown side by side (a view filter, a time range). A radiogroup of
 * buttons on the roving focus: the group is one tab stop; the arrow keys move and select, skipping disabled segments; Home and End
 * jump; a click selects. Binds with `[(value)]` or forms. Name it with `aria-label` (or `aria-labelledby`). On a narrow screen the
 * segments wrap instead of overflowing.
 *
 * ```html
 * <juice-segmented aria-label="Show" [(value)]="filter">
 *   <button juiceSegment value="all">All</button>
 *   <button juiceSegment value="unread">Unread</button>
 * </juice-segmented>
 * ```
 */
@Component({
  selector: 'juice-segmented',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  hostDirectives: [{ directive: JuiceRovingFocus }],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JuiceSegmented), multi: true }],
  host: {
    role: 'radiogroup',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '(focusout)': 'onFocusOut($event)',
  },
  template: '<ng-content />',
})
export class JuiceSegmented implements ControlValueAccessor {
  /** The selected segment's value; null for none. Two-way: `[(value)]`. */
  readonly value = model<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  private readonly segments = contentChildren(JuiceSegment, { descendants: true });
  private readonly roving = inject(JuiceRovingFocus);
  private onChangeFn: (value: string | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    loadStyles(JuiceSegmentedStyles);
    // The tab stop is the selected segment; an arrow (or a click) that moves the focus selects, as in a radio group.
    const index = computed(() => this.segments().findIndex((s) => s.value() === this.value()));
    this.roving.bindActiveIndex(index);
    this.roving.activeChange.subscribe((i) => {
      const s = this.segments()[i];
      const value = s?.value();
      if (value !== undefined && !this.isDisabled()) this.choose(value);
    });
  }

  /** @internal */
  choose(value: string): void {
    if (this.value() === value) return;
    this.value.set(value);
    this.onChangeFn(value);
  }

  /** Touched once the focus leaves the group, not when it moves between the group's own items. */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && (event.currentTarget as HTMLElement).contains(next)) return;
    this.onTouched();
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? null);
  }
  registerOnChange(fn: (value: string | null) => void): void {
    this.onChangeFn = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }
}
