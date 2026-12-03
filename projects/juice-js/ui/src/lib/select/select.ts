import { ActiveDescendantKeyManager, Highlightable } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition, Overlay, ScrollStrategy } from '@angular/cdk/overlay';
import {
  AfterContentChecked,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  Injector,
  Signal,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { JuiceField } from '../field/field';
import { nextId } from '../core/style-loader';
import { JuiceResponsive } from '../responsive/responsive';

/** What an option needs from its select. */
interface JuiceSelectHost {
  readonly value: Signal<unknown>;
  choose(option: JuiceOption): void;
  activate(option: JuiceOption): void;
}
const JUICE_SELECT_HOST = new InjectionToken<JuiceSelectHost>('JUICE_SELECT_HOST');

// The trigger follows the text-field rulebook exactly (it reads the --juice-field-* tokens); the list reads --juice-listbox-*.
const SELECT_STYLES = `
  juice-select { display: block; position: relative; font-family: var(--juice-font-sans); }
  .juice-select__trigger {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--juice-space-2);
    width: 100%;
    min-height: var(--juice-field-height);
    margin: 0;
    padding: 0 var(--juice-field-padding-x);
    border: 1px solid var(--juice-field-border);
    border-radius: var(--juice-field-radius);
    background: var(--juice-field-bg);
    color: var(--juice-field-fg);
    font-family: inherit;
    font-size: var(--juice-field-font-size);
    line-height: var(--juice-field-line-height);
    text-align: start;
    cursor: pointer;
    transition:
      border-color var(--juice-field-duration) var(--juice-field-ease),
      box-shadow var(--juice-field-duration) var(--juice-field-ease);
  }
  .juice-select__trigger:enabled:hover { border-color: var(--juice-field-border-hover); }
  .juice-select__trigger:focus-visible,
  .juice-select__trigger[aria-expanded='true'] {
    outline: none;
    border-color: var(--juice-field-border-focus);
    box-shadow: 0 0 0 3px var(--juice-field-focus-halo);
  }
  .juice-select__trigger[data-status='error'] { border-color: var(--juice-field-error); }
  .juice-select__trigger[data-status='error']:is(:focus-visible, [aria-expanded='true']) { box-shadow: 0 0 0 3px var(--juice-field-error-halo); }
  .juice-select__trigger[data-status='warning'] { border-color: var(--juice-field-warning); }
  .juice-select__trigger[data-status='warning']:is(:focus-visible, [aria-expanded='true']) { box-shadow: 0 0 0 3px var(--juice-field-warning-halo); }
  .juice-select__trigger[data-status='success'] { border-color: var(--juice-field-success); }
  .juice-select__trigger[data-status='success']:is(:focus-visible, [aria-expanded='true']) { box-shadow: 0 0 0 3px var(--juice-field-success-halo); }
  .juice-select__trigger:disabled {
    background: var(--juice-field-disabled-bg);
    border-color: var(--juice-field-disabled-border);
    color: var(--juice-field-disabled-fg);
    cursor: not-allowed;
  }
  .juice-select__value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .juice-select__placeholder { color: var(--juice-field-placeholder); }
  .juice-select__trigger:disabled .juice-select__placeholder { color: inherit; }
  .juice-select__chevron {
    flex: none;
    width: 1rem;
    height: 1rem;
    color: var(--juice-listbox-chevron);
    transition: transform var(--juice-field-duration) var(--juice-field-ease);
  }
  .juice-select__trigger[aria-expanded='true'] .juice-select__chevron { transform: rotate(180deg); }
  /* The CDK pane is a flex box: the panel must grow to fill it, or it shrinks to its content under a wide trigger. */
  .juice-select-panel {
    box-sizing: border-box;
    flex: 1 1 auto;
    width: 100%;
    max-height: var(--juice-listbox-max-height);
    margin: 0;
    padding: var(--juice-listbox-padding);
    overflow-y: auto;
    border: 1px solid var(--juice-listbox-border);
    border-radius: var(--juice-listbox-radius);
    background: var(--juice-listbox-bg);
    color: var(--juice-listbox-fg);
    box-shadow: var(--juice-listbox-shadow);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-field-font-size);
    line-height: var(--juice-field-line-height);
    animation: juice-select-in var(--juice-field-duration) var(--juice-field-ease);
  }
  @keyframes juice-select-in { from { opacity: 0; transform: translateY(-2px); } }
  juice-option {
    display: flex;
    align-items: center;
    gap: var(--juice-listbox-option-gap);
    min-height: var(--juice-listbox-option-height);
    padding: 0 var(--juice-listbox-option-padding-x);
    border-radius: var(--juice-listbox-option-radius);
    cursor: pointer;
  }
  /* Options wrap instead of truncating: on a narrow screen the rest of a long option is otherwise unreadable. */
  .juice-option__label { flex: 1 1 auto; min-width: 0; padding-block: var(--juice-space-1); overflow-wrap: anywhere; }
  .juice-option__check { flex: none; width: 1rem; height: 1rem; color: var(--juice-listbox-option-check); }
  juice-option.juice-option--active { background: var(--juice-listbox-option-active-bg); }
  juice-option[aria-selected='true'] { background: var(--juice-listbox-option-selected-bg); color: var(--juice-listbox-option-selected-fg); }
  juice-option[aria-selected='true'].juice-option--active { background: var(--juice-listbox-option-active-bg); }
  juice-option[aria-disabled='true'] { color: var(--juice-listbox-option-disabled-fg); cursor: not-allowed; }
  @media (prefers-reduced-motion: reduce) {
    .juice-select__trigger, .juice-select__chevron { transition: none; }
    .juice-select-panel { animation: none; }
  }
  @media (forced-colors: active) {
    .juice-select__trigger:is(:focus-visible, [aria-expanded='true']) { outline: 2px solid CanvasText; outline-offset: 1px; }
    juice-option.juice-option--active { outline: 1px solid Highlight; }
  }
`;

/** One choice in a `<juice-select>`. Its text is the label shown in the trigger and matched by typeahead. */
@Component({
  selector: 'juice-option',
  template: `<span class="juice-option__label"><ng-content /></span>
    @if (selected()) {
      <svg class="juice-option__check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5" /></svg>
    }`,
  styles: SELECT_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    role: 'option',
    '[id]': 'id',
    '[attr.aria-selected]': 'selected() ? "true" : "false"',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[class.juice-option--active]': 'active()',
    '(click)': 'select.choose(this)',
    '(mouseenter)': 'select.activate(this)',
  },
})
export class JuiceOption implements Highlightable {
  readonly value = input<unknown>();
  readonly isDisabled = input(false, { alias: 'disabled', transform: booleanAttribute });

  readonly id = nextId('juice-option');
  protected readonly select = inject(JUICE_SELECT_HOST);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly active = signal(false);
  protected readonly selected = computed(() => this.select.value() === this.value());

  /** Read by `ListKeyManager` through `skipPredicate`. */
  get disabled(): boolean {
    return this.isDisabled();
  }

  getLabel(): string {
    return (this.el.textContent ?? '').trim();
  }
  setActiveStyles(): void {
    this.active.set(true);
    this.el.scrollIntoView?.({ block: 'nearest' });
  }
  setInactiveStyles(): void {
    this.active.set(false);
  }
}

const POSITIONS: ConnectedPosition[] = [
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
];

/**
 * Single-select dropdown. Focus stays on the trigger (combobox pattern); the options are exposed through
 * `aria-activedescendant`. The list is an inline popover: it renders in the top layer (never clipped by `overflow` ancestors
 * or covered by drawers and dialogs) while it sits next to the trigger in the DOM, so it follows the region's theme, accent
 * and colour scheme live. It re-places itself when any ancestor scrolls.
 */
@Component({
  selector: 'juice-select',
  imports: [CdkConnectedOverlay, CdkOverlayOrigin],
  template: `
    <button
      #trigger
      type="button"
      class="juice-select__trigger"
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      role="combobox"
      aria-haspopup="listbox"
      [attr.id]="field?.controlId ?? triggerId"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="open() ? listboxId : null"
      [attr.aria-activedescendant]="open() ? activeId() : null"
      [attr.aria-label]="field ? null : label() || null"
      [attr.aria-describedby]="field?.describedBy() ?? null"
      [attr.aria-invalid]="field && field.invalid() ? 'true' : null"
      [attr.data-status]="field?.status() ?? null"
      [disabled]="isDisabled()"
      (click)="toggle()"
      (keydown)="onKeydown($event)"
      (blur)="onTouched()"
    >
      <span class="juice-select__value" [class.juice-select__placeholder]="!hasValue()" [attr.title]="hasValue() ? displayLabel() : null">{{ displayLabel() }}</span>
      <svg class="juice-select__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayMinWidth]="triggerWidth()"
      [cdkConnectedOverlayWidth]="responsive.mobile() ? triggerWidth() : ''"
      [cdkConnectedOverlayScrollStrategy]="scrollStrategy"
      [cdkConnectedOverlayViewportMargin]="8"
      cdkConnectedOverlayUsePopover="inline"
      (overlayOutsideClick)="onOutsideClick($event)"
      (detach)="close()"
    >
      <div
        class="juice-select-panel"
        role="listbox"
        [id]="listboxId"
        [attr.aria-label]="field ? null : label() || placeholder() || 'Options'"
        [attr.aria-labelledby]="field ? field.labelId : null"
        (mousedown)="$event.preventDefault()"
      >
        <ng-content />
      </div>
    </ng-template>
  `,
  styles: SELECT_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => JuiceSelect), multi: true },
    { provide: JUICE_SELECT_HOST, useExisting: forwardRef(() => JuiceSelect) },
  ],
})
export class JuiceSelect implements ControlValueAccessor, AfterContentChecked, JuiceSelectHost {
  readonly placeholder = input('');
  /** Accessible name when the select is not inside a `<juice-field>`. */
  readonly label = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly value = model<unknown>(undefined);

  protected readonly field = inject(JuiceField, { optional: true });
  protected readonly triggerId = nextId('juice-select');
  protected readonly listboxId = nextId('juice-listbox');
  protected readonly positions = POSITIONS;
  protected readonly scrollStrategy: ScrollStrategy = inject(Overlay).scrollStrategies.reposition();

  protected readonly open = signal(false);
  protected readonly triggerWidth = signal(0);
  /** On a phone the list is exactly as wide as the trigger (long options wrap); wider screens let it grow to its content. */
  protected readonly responsive = inject(JuiceResponsive);
  protected readonly activeId = signal<string | null>(null);
  protected readonly displayLabel = signal('');
  protected readonly hasValue = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private readonly options = contentChildren(JuiceOption, { descendants: true });
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly connected = viewChild(CdkConnectedOverlay);
  private readonly doc = inject(DOCUMENT);
  private stopScroll?: () => void;
  private readonly keys = new ActiveDescendantKeyManager<JuiceOption>(this.options, inject(Injector))
    .withTypeAhead(200)
    .withHomeAndEnd()
    .withPageUpDown()
    .skipPredicate((o) => o.disabled);

  private onChange: (v: unknown) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    this.keys.change.subscribe((i) => this.activeId.set(this.options()[i]?.id ?? null));
    inject(DestroyRef).onDestroy(() => this.stopScroll?.());
  }

  ngAfterContentChecked(): void {
    const match = this.options().find((o) => o.value() === this.value());
    const text = match ? match.getLabel() : this.placeholder();
    if (this.displayLabel() !== text) this.displayLabel.set(text);
    if (this.hasValue() !== !!match) this.hasValue.set(!!match);
  }

  writeValue(v: unknown): void {
    this.value.set(v);
  }
  registerOnChange(fn: (v: unknown) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(d: boolean): void {
    this.cvaDisabled.set(d);
    if (d) this.close();
  }

  choose(option: JuiceOption): void {
    if (option.disabled) return;
    this.value.set(option.value());
    this.onChange(option.value());
    this.close();
  }
  activate(option: JuiceOption): void {
    if (!option.disabled) this.keys.setActiveItem(option);
  }

  protected toggle(): void {
    if (this.open()) this.close();
    else this.show();
  }

  private show(): void {
    if (this.isDisabled() || this.open()) return;
    const trigger = this.trigger().nativeElement;
    this.triggerWidth.set(trigger.offsetWidth);
    // Re-place the list when any ancestor scrolls (a dialog body, a drawer, a scrolled panel), not only the window.
    const onScroll = () => this.connected()?.overlayRef?.updatePosition();
    this.doc.addEventListener('scroll', onScroll, { capture: true, passive: true });
    this.stopScroll = () => this.doc.removeEventListener('scroll', onScroll, { capture: true });
    this.open.set(true);
    const items = this.options();
    const selected = items.findIndex((o) => o.value() === this.value() && !o.disabled);
    if (selected >= 0) this.keys.setActiveItem(selected);
    else this.keys.setFirstItemActive();
  }

  protected close(): void {
    if (!this.open()) return;
    this.stopScroll?.();
    this.stopScroll = undefined;
    this.open.set(false);
    this.keys.setActiveItem(-1);
  }

  protected onOutsideClick(e: MouseEvent): void {
    if (!this.trigger().nativeElement.contains(e.target as Node)) this.close();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (this.isDisabled() || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key;
    if (!this.open()) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        e.preventDefault();
        this.show();
      } else if (key.length === 1) {
        this.show();
        this.keys.onKeydown(e);
      }
      return;
    }
    if (key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.close();
    } else if (key === 'Tab') {
      this.close(); // closes without selecting; focus moves on naturally
    } else if (key === 'Enter' || key === ' ') {
      e.preventDefault();
      const active = this.keys.activeItem;
      if (active) this.choose(active);
    } else {
      this.keys.onKeydown(e);
    }
  }
}
