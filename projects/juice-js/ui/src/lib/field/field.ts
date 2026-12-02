import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  DoCheck,
  ViewEncapsulation,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { loadStyles, nextId } from '../core/style-loader';

const FIELD_STYLES = `
  juice-field { display: flex; flex-direction: column; gap: var(--juice-space-1); font-family: var(--juice-font-sans); }
  .juice-field__label { color: var(--juice-color-text); font-size: var(--juice-text-sm); font-weight: var(--juice-weight-medium); }
  .juice-field__hint { color: var(--juice-color-text-muted); font-size: var(--juice-text-xs); }
  .juice-field__error { color: var(--juice-color-bad); font-size: var(--juice-text-xs); }
  input[juiceInput], textarea[juiceInput] {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--juice-control-height-md);
    padding: 0 var(--juice-space-3);
    border: 1px solid var(--juice-color-border-strong);
    border-radius: var(--juice-radius-md);
    background: var(--juice-color-surface);
    color: var(--juice-color-text);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-text-sm);
    transition: border-color var(--juice-duration-fast) var(--juice-ease-standard);
  }
  textarea[juiceInput] { padding-top: var(--juice-space-2); padding-bottom: var(--juice-space-2); line-height: 1.5; resize: vertical; }
  input[juiceInput]::placeholder, textarea[juiceInput]::placeholder { color: var(--juice-color-text-subtle); }
  input[juiceInput]:hover, textarea[juiceInput]:hover { border-color: var(--juice-color-text-muted); }
  input[juiceInput]:focus-visible, textarea[juiceInput]:focus-visible {
    outline: 2px solid var(--juice-color-focus-ring);
    outline-offset: 1px;
  }
  input[juiceInput][aria-invalid='true'], textarea[juiceInput][aria-invalid='true'] { border-color: var(--juice-color-bad); }
  input[juiceInput]:disabled, textarea[juiceInput]:disabled {
    background: var(--juice-color-disabled-bg);
    color: var(--juice-color-disabled-text);
    cursor: not-allowed;
  }
`;

/** What a control inside `<juice-field>` needs from it. */
export interface JuiceFieldControl {
  readonly controlId: string;
  readonly labelId: string;
  readonly describedBy: () => string | null;
  readonly invalid: () => boolean;
}

/**
 * Label, hint and error wrapper for one form control. The projected `[juiceInput]` (or `<juice-select>`) gets the id the
 * label points at, `aria-describedby` for hint and error, and `aria-invalid`.
 */
@Component({
  selector: 'juice-field',
  template: `
    <label class="juice-field__label" [id]="labelId" [attr.for]="controlId">{{ label() }}</label>
    <ng-content />
    @if (hint()) {
      <div class="juice-field__hint" [id]="hintId">{{ hint() }}</div>
    }
    @if (error()) {
      <div class="juice-field__error" [id]="errorId">{{ error() }}</div>
    }
  `,
  styles: FIELD_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class JuiceField {
  readonly label = input.required<string>();
  readonly hint = input<string>('');
  readonly error = input<string>('');

  readonly controlId = nextId('juice-field');
  readonly hintId = `${this.controlId}-hint`;
  readonly errorId = `${this.controlId}-error`;
  readonly labelId = `${this.controlId}-label`;
  readonly invalid = () => !!this.error();

  readonly describedBy = computed(() => {
    const ids = [this.hint() ? this.hintId : '', this.error() ? this.errorId : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });
}

/** Styles for the text input, wired to a surrounding `<juice-field>` when there is one. */
@Directive({
  selector: 'input[juiceInput], textarea[juiceInput]',
  host: {
    '[attr.id]': 'field?.controlId ?? null',
    '[attr.aria-describedby]': 'field?.describedBy() ?? null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '(blur)': 'sync()',
    '(input)': 'sync()',
  },
})
export class JuiceInput implements DoCheck {
  protected readonly field = inject(JuiceField, { optional: true });
  private readonly control = inject(NgControl, { optional: true, self: true });
  private readonly state = signal(false);

  /** Invalid is shown only once the user has touched the control (or the field was given an error without a form control). */
  protected readonly invalid = computed(() => this.state() || (!this.control && !!this.field?.error()));

  constructor() {
    loadStyles(JuiceFieldStyles);
  }

  ngDoCheck(): void {
    this.sync();
  }

  protected sync(): void {
    const c = this.control;
    this.state.set(!!c && !!c.invalid && !!c.touched);
  }
}

@Component({ selector: 'juice-field-styles', template: '', styles: FIELD_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceFieldStyles {}
