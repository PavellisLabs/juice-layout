import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  DoCheck,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  inject,
  input,
  signal,
} from '@angular/core';
import { NgControl } from '@angular/forms';
import { loadStyles, nextId } from '../core/style-loader';

// One rulebook for every text control (input, textarea, and the select trigger, which reads the same tokens):
// content 14/20, label 13/20 medium, assistance 12/16; one edge; focus = accent edge + soft halo, never a second outline.
const FIELD_STYLES = `
  juice-field { display: flex; flex-direction: column; font-family: var(--juice-font-sans); }
  .juice-field__label {
    margin-bottom: var(--juice-field-label-gap);
    color: var(--juice-field-label);
    font-size: var(--juice-field-label-font-size);
    font-weight: var(--juice-field-label-font-weight);
    line-height: 1.25rem;
  }
  .juice-field__message {
    display: flex;
    align-items: flex-start;
    gap: 0.375rem;
    margin-top: var(--juice-field-message-gap);
    color: var(--juice-field-hint);
    font-size: var(--juice-field-message-font-size);
    line-height: var(--juice-field-message-line-height);
  }
  .juice-field__message[data-status='error'] { color: var(--juice-field-error); }
  .juice-field__message[data-status='warning'] { color: var(--juice-field-warning); }
  .juice-field__message[data-status='success'] { color: var(--juice-field-success); }
  .juice-field__icon { flex: none; width: 0.875rem; height: 0.875rem; margin-top: 1px; }
  .juice-field__counter { margin-left: auto; padding-left: var(--juice-space-2); color: var(--juice-field-counter-fg); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .juice-field__counter[data-level='near'] { color: var(--juice-field-warning); }
  .juice-field__counter[data-level='limit'] { color: var(--juice-field-error); }
  .juice-field__errors { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  juice-field-error { display: block; }

  /* The control row: the control with an optional prefix and suffix (an icon, a unit, a clear or show button). With an affix the
     row is the field's edge (border, focus halo, status colour) and the control inside drops its own. */
  .juice-field__control { display: flex; align-items: center; min-width: 0; }
  .juice-field__control > :is(input, textarea)[juiceInput], .juice-field__control > juice-select { flex: 1 1 auto; min-width: 0; }
  [juiceFieldPrefix], [juiceFieldSuffix] {
    display: inline-flex; flex: none; align-items: center; gap: var(--juice-space-1);
    color: var(--juice-field-hint); font-size: var(--juice-field-font-size); line-height: var(--juice-field-line-height);
  }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]) {
    --_edge: var(--juice-field-border);
    --_halo: 0 0 #0000;
    box-sizing: border-box;
    gap: var(--juice-space-2);
    min-height: var(--juice-field-height);
    padding-inline: var(--juice-field-padding-x);
    border-radius: var(--juice-field-radius);
    background: var(--juice-field-bg);
    /* The edge is an inset shadow, not a border, so the control inside keeps the full field height (44px with touch). */
    box-shadow: inset 0 0 0 1px var(--_edge), var(--_halo);
    transition: box-shadow var(--juice-field-duration) var(--juice-field-ease);
  }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> textarea[juiceInput]) {
    align-items: flex-start; padding-block: var(--juice-field-textarea-padding-y);
  }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]) > :is(input, textarea)[juiceInput],
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]) > :is(input, textarea)[juiceInput]:is(:hover, :focus, [data-status], [readonly], :disabled) {
    min-height: var(--juice-field-height);
    padding-inline: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput]:enabled:not([readonly])):hover { --_edge: var(--juice-field-border-hover); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput]:focus) { --_edge: var(--juice-field-border-focus); --_halo: 0 0 0 3px var(--juice-field-focus-halo); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][data-status='error']) { --_edge: var(--juice-field-error); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][data-status='error']:focus) { --_halo: 0 0 0 3px var(--juice-field-error-halo); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][data-status='warning']) { --_edge: var(--juice-field-warning); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][data-status='warning']:focus) { --_halo: 0 0 0 3px var(--juice-field-warning-halo); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][data-status='success']) { --_edge: var(--juice-field-success); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][data-status='success']:focus) { --_halo: 0 0 0 3px var(--juice-field-success-halo); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput][readonly]) { --_edge: var(--juice-field-readonly-border); background: var(--juice-field-readonly-bg); }
  .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput]:disabled) {
    --_edge: var(--juice-field-disabled-border); background: var(--juice-field-disabled-bg); color: var(--juice-field-disabled-fg);
  }
  @media (forced-colors: active) {
    .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]) { outline: 1px solid CanvasText; outline-offset: -1px; }
    .juice-field__control:has(> [juiceFieldPrefix], > [juiceFieldSuffix]):has(> [juiceInput]:focus) { outline: 2px solid CanvasText; outline-offset: 1px; }
  }
  .juice-field__live { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

  :is(input, textarea)[juiceInput] {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--juice-field-height);
    margin: 0;
    padding: 0 var(--juice-field-padding-x);
    border: 1px solid var(--juice-field-border);
    border-radius: var(--juice-field-radius);
    background: var(--juice-field-bg);
    color: var(--juice-field-fg);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-field-font-size);
    line-height: var(--juice-field-line-height);
    transition:
      border-color var(--juice-field-duration) var(--juice-field-ease),
      box-shadow var(--juice-field-duration) var(--juice-field-ease);
  }
  textarea[juiceInput] {
    display: block;
    min-height: var(--juice-field-textarea-min-height);
    padding-block: var(--juice-field-textarea-padding-y);
    resize: vertical;
  }
  :is(input, textarea)[juiceInput]::placeholder { color: var(--juice-field-placeholder); opacity: 1; }
  :is(input, textarea)[juiceInput]:enabled:not([readonly]):hover { border-color: var(--juice-field-border-hover); }
  :is(input, textarea)[juiceInput]:focus {
    outline: none;
    border-color: var(--juice-field-border-focus);
    box-shadow: 0 0 0 3px var(--juice-field-focus-halo);
  }
  :is(input, textarea)[juiceInput][data-status='error'] { border-color: var(--juice-field-error); }
  :is(input, textarea)[juiceInput][data-status='error']:focus { box-shadow: 0 0 0 3px var(--juice-field-error-halo); }
  :is(input, textarea)[juiceInput][data-status='warning'] { border-color: var(--juice-field-warning); }
  :is(input, textarea)[juiceInput][data-status='warning']:focus { box-shadow: 0 0 0 3px var(--juice-field-warning-halo); }
  :is(input, textarea)[juiceInput][data-status='success'] { border-color: var(--juice-field-success); }
  :is(input, textarea)[juiceInput][data-status='success']:focus { box-shadow: 0 0 0 3px var(--juice-field-success-halo); }
  :is(input, textarea)[juiceInput][readonly] { background: var(--juice-field-readonly-bg); border-color: var(--juice-field-readonly-border); }
  :is(input, textarea)[juiceInput]:disabled {
    background: var(--juice-field-disabled-bg);
    border-color: var(--juice-field-disabled-border);
    color: var(--juice-field-disabled-fg);
    cursor: not-allowed;
  }
  :is(input, textarea)[juiceInput]:disabled::placeholder { color: var(--juice-field-disabled-fg); }
  @media (prefers-reduced-motion: reduce) { :is(input, textarea)[juiceInput] { transition: none; } }
  /* Forced colours drop box-shadow, so focus falls back to a system-coloured outline. */
  @media (forced-colors: active) { :is(input, textarea)[juiceInput]:focus { outline: 2px solid CanvasText; outline-offset: 1px; } }
`;

export type JuiceFieldStatus = 'error' | 'warning' | 'success';

/** One error message inside a `<juice-field>`, usually behind its own `@if`. It shows with the field's other errors. */
@Component({
  selector: 'juice-field-error',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuiceFieldError {}

/** What a control inside `<juice-field>` needs from it. */
export interface JuiceFieldControl {
  readonly controlId: string;
  readonly labelId: string;
  readonly describedBy: () => string | null;
  readonly invalid: () => boolean;
}

/**
 * Label, hint, status message and optional character counter for one form control. The projected `[juiceInput]` (or
 * `<juice-select>`) gets the id the label points at, `aria-describedby` for the message and counter, `aria-invalid` for
 * an error, and `data-status` for its edge. A status message (error over warning over success) replaces the hint while it
 * shows. `counter` shows `length / maxlength` for a control with a `maxlength`; screen readers hear only the 90% and limit
 * thresholds, not every keystroke.
 *
 * Errors: `error` takes one message or several (`string[]`), and `<juice-field-error>` elements projected into the field (each
 * behind its own `@if`, as `<mat-error>` was) count too; every error shows, together, under one icon.
 * Affixes: `[juiceFieldPrefix]` and `[juiceFieldSuffix]` sit before and after the control (an icon, a unit, a clear or show
 * button); with one, the control row carries the edge, focus halo and status colour.
 */
@Component({
  selector: 'juice-field',
  template: `
    <label class="juice-field__label" [id]="labelId" [attr.for]="controlId">{{ label() }}</label>
    <div class="juice-field__control">
      <ng-content select="[juiceFieldPrefix]" />
      <ng-content />
      <ng-content select="[juiceFieldSuffix]" />
    </div>
    @if (message() || hasError() || showCounter()) {
      <div class="juice-field__message" [attr.data-status]="status()">
        @if (message() || hasError()) {
          @switch (status()) {
            @case ('error') {
              <svg class="juice-field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" /><path d="M12 8v4M12 16h.01" /></svg>
            }
            @case ('warning') {
              <svg class="juice-field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" /><path d="M12 9v4M12 17h.01" /></svg>
            }
            @case ('success') {
              <svg class="juice-field__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></svg>
            }
          }
          @if (status() === 'error') {
            <div class="juice-field__errors" [id]="messageId">
              @for (e of errors(); track $index) { <span class="juice-field__error">{{ e }}</span> }
              <ng-content select="juice-field-error" />
            </div>
          } @else {
            <span [id]="messageId">{{ message() }}</span>
          }
        }
        @if (showCounter()) {
          <span class="juice-field__counter" [id]="counterId" [attr.data-level]="level()">{{ length() }} / {{ max() }}</span>
        }
      </div>
    }
    @if (showCounter()) {
      <span class="juice-field__live" aria-live="polite">{{ announcement() }}</span>
    }
  `,
  styles: FIELD_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class JuiceField implements JuiceFieldControl {
  readonly label = input.required<string>();
  readonly hint = input<string>('');
  /** One error message, or several. */
  readonly error = input<string | readonly string[]>('');
  readonly warning = input<string>('');
  readonly success = input<string>('');
  readonly counter = input(false, { transform: booleanAttribute });

  readonly controlId = nextId('juice-field');
  readonly messageId = `${this.controlId}-message`;
  readonly counterId = `${this.controlId}-counter`;
  readonly labelId = `${this.controlId}-label`;
  /** @deprecated since 3.0: the hint and the status message share one element; use `messageId`. */
  readonly hintId = this.messageId;
  /** @deprecated since 3.0: use `messageId`. */
  readonly errorId = this.messageId;

  /** Length and `maxlength` of the projected control, reported by `[juiceInput]`. */
  readonly length = signal(0);
  readonly max = signal<number | null>(null);

  /** The error messages given through `error` (empty strings dropped). */
  readonly errors = computed<readonly string[]>(() => {
    const e = this.error();
    return (typeof e === 'string' ? [e] : e).filter((x) => !!x);
  });
  private readonly projectedErrors = contentChildren(JuiceFieldError);
  /** Whether any error shows: a message in `error` or a projected `<juice-field-error>`. */
  readonly hasError = computed(() => this.errors().length > 0 || this.projectedErrors().length > 0);
  readonly status = computed<JuiceFieldStatus | null>(() =>
    this.hasError() ? 'error' : this.warning() ? 'warning' : this.success() ? 'success' : null,
  );
  readonly message = computed(() => {
    const s = this.status();
    // Projected <juice-field-error>s are not text here: for them the message is empty and the template gates on hasError().
    return s === 'error' ? this.errors().join(' ') : s === 'warning' ? this.warning() : s === 'success' ? this.success() : this.hint();
  });
  readonly invalid = () => this.hasError();

  protected readonly showCounter = computed(() => this.counter() && this.max() !== null);
  protected readonly level = computed<'near' | 'limit' | null>(() => {
    const max = this.max();
    if (!this.counter() || max === null || max <= 0) return null;
    const n = this.length();
    return n >= max ? 'limit' : n >= max * 0.9 ? 'near' : null;
  });
  protected readonly announcement = computed(() =>
    this.level() === 'limit' ? 'Character limit reached' : this.level() === 'near' ? 'Approaching the character limit' : '',
  );

  readonly describedBy = computed(() => {
    const ids = [this.message() || this.hasError() ? this.messageId : '', this.showCounter() ? this.counterId : ''].filter(Boolean);
    return ids.length ? ids.join(' ') : null;
  });
}

/** Styles for the text input and textarea, wired to a surrounding `<juice-field>` when there is one. */
@Directive({
  selector: 'input[juiceInput], textarea[juiceInput]',
  host: {
    '[attr.id]': 'field?.controlId ?? null',
    '[attr.aria-describedby]': 'field?.describedBy() ?? null',
    '[attr.aria-invalid]': 'invalid() ? "true" : null',
    '[attr.data-status]': 'status()',
    '(blur)': 'sync()',
    '(input)': 'sync()',
  },
})
export class JuiceInput implements DoCheck {
  protected readonly field = inject(JuiceField, { optional: true });
  private readonly control = inject(NgControl, { optional: true, self: true });
  private readonly el = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef).nativeElement;
  private readonly state = signal(false);

  /** Invalid is shown only once the user has touched the control (or the field was given an error without a form control). */
  protected readonly invalid = computed(() => this.state() || (!this.control && !!this.field?.hasError()));
  /** The field's status edge; an error edge waits for `invalid`, like `aria-invalid`. */
  protected readonly status = computed(() => {
    const s = this.field?.status() ?? null;
    return s === 'error' && !this.invalid() && !!this.control ? null : s;
  });

  constructor() {
    loadStyles(JuiceFieldStyles);
  }

  ngDoCheck(): void {
    this.sync();
  }

  protected sync(): void {
    const c = this.control;
    this.state.set(!!c && !!c.invalid && !!c.touched);
    const f = this.field;
    if (f) {
      f.length.set(this.el.value.length);
      f.max.set(this.el.maxLength > 0 ? this.el.maxLength : null);
    }
  }
}

@Component({ selector: 'juice-field-styles', template: '', styles: FIELD_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceFieldStyles {}
