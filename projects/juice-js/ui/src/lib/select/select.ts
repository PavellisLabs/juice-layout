import { ActiveDescendantKeyManager, Highlightable } from '@angular/cdk/a11y';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition, Overlay, ScrollStrategy } from '@angular/cdk/overlay';
import {
  AfterContentChecked,
  ChangeDetectionStrategy,
  Component,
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
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { JuiceField } from '../field/field';
import { nextId } from '../core/style-loader';

/** What an option needs from its select. */
interface JuiceSelectHost {
  readonly value: Signal<unknown>;
  choose(option: JuiceOption): void;
  activate(option: JuiceOption): void;
}
const JUICE_SELECT_HOST = new InjectionToken<JuiceSelectHost>('JUICE_SELECT_HOST');

const SELECT_STYLES = `
  juice-select { display: block; position: relative; font-family: var(--juice-font-sans); }
  .juice-select__trigger {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--juice-space-2);
    width: 100%;
    min-height: var(--juice-control-height-md);
    padding: 0 var(--juice-space-3);
    border: 1px solid var(--juice-color-border-strong);
    border-radius: var(--juice-radius-md);
    background: var(--juice-color-surface);
    color: var(--juice-color-text);
    font: inherit;
    font-size: var(--juice-text-sm);
    text-align: start;
    cursor: pointer;
  }
  .juice-select__trigger:hover { border-color: var(--juice-color-text-muted); }
  .juice-select__trigger:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: 1px; }
  .juice-select__trigger[aria-invalid='true'] { border-color: var(--juice-color-bad); }
  .juice-select__trigger:disabled { background: var(--juice-color-disabled-bg); color: var(--juice-color-disabled-text); cursor: not-allowed; }
  .juice-select__value { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .juice-select__placeholder { color: var(--juice-color-text-muted); }
  .juice-select__chevron { flex: none; width: 1em; height: 1em; }
  .juice-select-panel {
    box-sizing: border-box;
    max-height: 18rem;
    margin: 0;
    padding: var(--juice-space-1);
    overflow-y: auto;
    border: 1px solid var(--juice-color-border);
    border-radius: var(--juice-radius-md);
    background: var(--juice-color-surface-raised);
    color: var(--juice-color-text);
    box-shadow: var(--juice-shadow-overlay);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-text-sm);
  }
  juice-option {
    display: block;
    padding: var(--juice-space-2) var(--juice-space-3);
    border-radius: var(--juice-radius-sm);
    cursor: pointer;
  }
  juice-option.juice-option--active { background: var(--juice-color-accent-subtle); }
  juice-option[aria-selected='true'] { font-weight: var(--juice-weight-semibold); }
  juice-option[aria-disabled='true'] { color: var(--juice-color-disabled-text); cursor: not-allowed; }
`;

/** One choice in a `<juice-select>`. Its text is the label shown in the trigger and matched by typeahead. */
@Component({
  selector: 'juice-option',
  template: '<ng-content />',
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
 * `aria-activedescendant`. The list opens in a CDK overlay, so it is not clipped by scrolling or `overflow` ancestors.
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
      [disabled]="isDisabled()"
      (click)="toggle()"
      (keydown)="onKeydown($event)"
      (blur)="onTouched()"
    >
      <span class="juice-select__value" [class.juice-select__placeholder]="!hasValue()">{{ displayLabel() }}</span>
      <svg class="juice-select__chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayMinWidth]="triggerWidth()"
      [cdkConnectedOverlayScrollStrategy]="scrollStrategy"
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
  protected readonly activeId = signal<string | null>(null);
  protected readonly displayLabel = signal('');
  protected readonly hasValue = signal(false);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private readonly options = contentChildren(JuiceOption, { descendants: true });
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly keys = new ActiveDescendantKeyManager<JuiceOption>(this.options, inject(Injector))
    .withTypeAhead(200)
    .withHomeAndEnd()
    .skipPredicate((o) => o.disabled);

  private onChange: (v: unknown) => void = () => undefined;
  protected onTouched: () => void = () => undefined;

  constructor() {
    this.keys.change.subscribe((i) => this.activeId.set(this.options()[i]?.id ?? null));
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
    this.triggerWidth.set(this.trigger().nativeElement.offsetWidth);
    this.open.set(true);
    const items = this.options();
    const selected = items.findIndex((o) => o.value() === this.value() && !o.disabled);
    if (selected >= 0) this.keys.setActiveItem(selected);
    else this.keys.setFirstItemActive();
  }

  protected close(): void {
    if (!this.open()) return;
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
