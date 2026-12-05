import {
  ChangeDetectionStrategy, Component, Directive, ElementRef, ViewEncapsulation, booleanAttribute, computed, contentChildren, effect, forwardRef,
  inject, input, model, signal, untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { loadStyles, nextId } from '../core/style-loader';

const RADIO_STYLES = `
  input[type='radio'][juiceRadio] {
    appearance: none;
    box-sizing: border-box;
    position: relative;
    flex: none;
    width: var(--juice-radio-size);
    height: var(--juice-radio-size);
    margin: 0;
    border: 1px solid var(--juice-radio-border);
    border-radius: 50%;
    background: var(--juice-radio-bg);
    vertical-align: middle;
    cursor: pointer;
    transition:
      background-color var(--juice-radio-duration) var(--juice-radio-ease),
      border-color var(--juice-radio-duration) var(--juice-radio-ease);
  }
  /* Checked: the accent fill with a dot in the checked mark's colour. */
  input[type='radio'][juiceRadio]:checked {
    border-color: var(--juice-radio-checked-bg);
    background: radial-gradient(circle, var(--juice-radio-checked-fg) 0 calc(var(--juice-radio-dot-size) / 2), transparent calc(var(--juice-radio-dot-size) / 2 + 0.5px)),
      var(--juice-radio-checked-bg);
  }
  input[type='radio'][juiceRadio]:enabled:hover,
  label:hover > input[type='radio'][juiceRadio]:enabled { border-color: var(--juice-radio-hover-border); }
  input[type='radio'][juiceRadio]:enabled:checked:hover,
  label:hover > input[type='radio'][juiceRadio]:enabled:checked { border-color: var(--juice-radio-checked-hover-bg); background-color: var(--juice-radio-checked-hover-bg); }
  input[type='radio'][juiceRadio]:enabled:active,
  label:active > input[type='radio'][juiceRadio]:enabled { background-color: var(--juice-radio-active-bg); }
  input[type='radio'][juiceRadio]:enabled:checked:active,
  label:active > input[type='radio'][juiceRadio]:enabled:checked { border-color: var(--juice-radio-checked-active-bg); background-color: var(--juice-radio-checked-active-bg); }
  input[type='radio'][juiceRadio]:focus-visible { outline: 2px solid var(--juice-radio-focus-ring); outline-offset: 2px; }
  /* Disabled: an empty one keeps its edge; a checked one keeps a neutral fill and its dot. */
  input[type='radio'][juiceRadio]:disabled {
    border-color: var(--juice-radio-disabled-border);
    background: var(--juice-radio-disabled-bg);
    cursor: not-allowed;
  }
  input[type='radio'][juiceRadio]:disabled:checked {
    border-color: var(--juice-radio-disabled-checked-bg);
    background: radial-gradient(circle, var(--juice-radio-disabled-checked-fg) 0 calc(var(--juice-radio-dot-size) / 2), transparent calc(var(--juice-radio-dot-size) / 2 + 0.5px)),
      var(--juice-radio-disabled-checked-bg);
  }
  /* A radio without a wrapping label still offers a target of --juice-target-size. */
  input[type='radio'][juiceRadio]:not(label > *)::after {
    content: ''; position: absolute; top: 50%; left: 50%;
    width: var(--juice-target-size); height: var(--juice-target-size); transform: translate(-50%, -50%);
  }
  /* A <label> that wraps it: the selection label type, the circle centred on the first line, a row of at least the target size. */
  :where(label:has(> input[type='radio'][juiceRadio])) {
    display: inline-flex;
    align-items: flex-start;
    box-sizing: border-box;
    min-height: var(--juice-target-size);
    padding-block: max(0px, (var(--juice-target-size) - 1lh) / 2);
    gap: var(--juice-radio-label-gap);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-radio-label-font-size);
    font-weight: var(--juice-radio-label-font-weight);
    line-height: var(--juice-radio-label-line-height);
    color: var(--juice-radio-label-fg);
    cursor: pointer;
  }
  /* 1lh is the element's own line height: the circle takes the label's font, so it is the label's line. */
  :where(label:has(> input[type='radio'][juiceRadio])) > input[type='radio'][juiceRadio] {
    font: inherit;
    margin-block-start: calc((1lh - var(--juice-radio-size)) / 2);
  }
  :where(label:has(> input[type='radio'][juiceRadio]:disabled)) { color: var(--juice-radio-label-disabled-fg); cursor: not-allowed; }

  /* The group: its name above, the options in a column (default) or a wrapping row. */
  juice-radio-group { display: block; min-width: 0; }
  .juice-radio-group__label {
    display: block;
    margin-bottom: var(--juice-space-2);
    color: var(--juice-color-text);
    font: var(--juice-field-label-font-weight) var(--juice-field-label-font-size) / 1.25rem var(--juice-font-sans);
  }
  .juice-radio-group__options { display: flex; flex-direction: column; align-items: flex-start; gap: var(--juice-radio-group-gap); }
  juice-radio-group[data-orientation='horizontal'] .juice-radio-group__options { flex-direction: row; flex-wrap: wrap; column-gap: var(--juice-radio-group-gap-inline); }

  @media (prefers-reduced-motion: reduce) { input[type='radio'][juiceRadio] { transition: none; } }
  @media (forced-colors: active) {
    input[type='radio'][juiceRadio] { appearance: auto; border: 0; background: none; }
  }
`;

@Component({ selector: 'juice-radio-styles', template: '', styles: RADIO_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceRadioStyles {}

/**
 * A styled native radio button. Inside a `<juice-radio-group>` it gets the group's name and checked state; on its own, give it a
 * `name` like any radio. Wrap it in a `<label>` with its text after it, or give it `aria-label`.
 */
@Directive({ selector: 'input[type=radio][juiceRadio]' })
export class JuiceRadio {
  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  constructor() {
    loadStyles(JuiceRadioStyles);
  }
}

/**
 * A set of radio buttons with one value: a `radiogroup` named by `label` (or `aria-label`). It gives its radios one name, keeps the
 * one whose `value` matches checked, and binds with `[(value)]` or forms (`[formControl]`, `[(ngModel)]`). The arrow keys and the
 * single tab stop are the browser's own radio behaviour. `orientation="horizontal"` lays the options out in a wrapping row.
 *
 * ```html
 * <juice-radio-group label="Severity" [(value)]="severity">
 *   <label><input type="radio" juiceRadio value="low" /> Low</label>
 *   <label><input type="radio" juiceRadio value="high" /> High</label>
 * </juice-radio-group>
 * ```
 */
@Component({
  selector: 'juice-radio-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JuiceRadioGroup), multi: true }],
  host: {
    role: 'radiogroup',
    '[attr.aria-labelledby]': 'label() ? labelId : null',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '[attr.data-orientation]': 'orientation()',
    '(change)': 'onChange($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    @if (label()) { <span class="juice-radio-group__label" [id]="labelId">{{ label() }}</span> }
    <div class="juice-radio-group__options"><ng-content /></div>
  `,
})
export class JuiceRadioGroup implements ControlValueAccessor {
  /** The group's visible name. Without it, give the group an `aria-label`. */
  readonly label = input('');
  /** The checked radio's value; null for none. Two-way: `[(value)]`. */
  readonly value = model<string | null>(null);
  /** The radios' shared name (generated when not given). */
  readonly name = input<string>('');
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** Disables every radio in the group. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Disabled by a form control (setDisabledState). */
  private readonly formDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());

  protected readonly labelId = nextId('juice-radio-group-label');
  private readonly generatedName = nextId('juice-radio-group');
  private readonly radios = contentChildren(JuiceRadio, { descendants: true });
  private onChangeFn: (value: string | null) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    loadStyles(JuiceRadioStyles);
    effect(() => {
      const radios = this.radios();
      const value = this.value();
      const name = this.name() || this.generatedName;
      const disabled = this.isDisabled();
      untracked(() => {
        for (const r of radios) {
          r.element.name = name;
          r.element.checked = value !== null && r.element.value === value;
          // Disabling the group remembers each radio's own disabled state, and enabling it restores that state.
          const own = r.element.dataset['juiceOwnDisabled'];
          if (disabled) {
            if (own === undefined) r.element.dataset['juiceOwnDisabled'] = String(r.element.disabled);
            r.element.disabled = true;
          } else if (own !== undefined) {
            r.element.disabled = own === 'true';
            delete r.element.dataset['juiceOwnDisabled'];
          }
        }
      });
    });
  }

  protected onChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.type !== 'radio' || !target.checked) return;
    this.value.set(target.value);
    this.onChangeFn(target.value);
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
