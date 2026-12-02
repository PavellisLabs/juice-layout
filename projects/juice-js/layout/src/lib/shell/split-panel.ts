import {
  ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, ViewEncapsulation, computed, effect, inject, input, model, numberAttribute,
  untracked,
} from '@angular/core';

/** The two panes' shares of the split, in percent: `[start, end]`, adding up to 100. */
export type JuiceSplitSizes = readonly [number, number];

/**
 * Two panes side by side (`orientation="horizontal"`, the default) or one above the other (`vertical`), with a separator between them
 * that resizes them: dragged, or with the arrow keys (`step` percent), Home and End. Each pane keeps at least `min` percent.
 * Two-way: `[(sizes)]`. With `storageKey`, the sizes are remembered in this browser; a stored value that is not a valid split is ignored.
 *
 * ```html
 * <juice-split-panel storageKey="orders.split" [(sizes)]="sizes">
 *   <section juiceSplitStart>…</section>
 *   <section juiceSplitEnd>…</section>
 * </juice-split-panel>
 * ```
 */
@Component({
  selector: 'juice-split-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { 'class': 'juice-split-panel', '[class.juice-split-panel--vertical]': 'orientation() === "vertical"' },
  template: `
    <div class="juice-split-panel__pane" [style.flex-basis]="'calc(' + sizes()[0] + '% - 3px)'"><ng-content select="[juiceSplitStart]" /></div>
    <div class="juice-split-panel__separator" role="separator" tabindex="0"
      [attr.aria-orientation]="orientation() === 'vertical' ? 'horizontal' : 'vertical'"
      [attr.aria-valuenow]="round(sizes()[0])" [attr.aria-valuemin]="bounds().min" [attr.aria-valuemax]="bounds().max"
      [attr.aria-label]="label()"
      (keydown)="onKeydown($event)" (pointerdown)="onPointerDown($event)"></div>
    <div class="juice-split-panel__pane" [style.flex-basis]="'calc(' + sizes()[1] + '% - 3px)'"><ng-content select="[juiceSplitEnd]" /></div>
  `,
  styles: `
    .juice-split-panel { display: flex; width: 100%; height: 100%; min-width: 0; min-height: 0; }
    .juice-split-panel--vertical { flex-direction: column; }
    .juice-split-panel__pane { flex-grow: 0; flex-shrink: 0; min-width: 0; min-height: 0; overflow: auto; }
    .juice-split-panel__separator {
      flex: 0 0 6px; cursor: col-resize; touch-action: none;
      background: linear-gradient(var(--juice-panel-resize-handle), var(--juice-panel-resize-handle)) center / 1px 100% no-repeat;
    }
    .juice-split-panel--vertical > .juice-split-panel__separator { cursor: row-resize; background-size: 100% 1px; }
    .juice-split-panel__separator:hover { background-color: var(--juice-color-accent-subtle); }
    .juice-split-panel__separator:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
  `,
})
export class JuiceSplitPanel {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  readonly sizes = model<JuiceSplitSizes>([50, 50]);
  /** The smallest share of either pane, in percent (0 to 50). */
  readonly min = input(10, { transform: numberAttribute });
  /** How far an arrow key moves the separator, in percent. */
  readonly step = input(5, { transform: numberAttribute });
  /** Remembers the sizes in localStorage under this key. */
  readonly storageKey = input<string | null>(null);
  /** The separator's accessible name. */
  readonly label = input('Resize panes');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);

  protected readonly bounds = computed(() => {
    const min = Math.min(50, Math.max(0, Number.isFinite(this.min()) ? this.min() : 10));
    return { min, max: 100 - min };
  });

  constructor() {
    // The stored sizes, once the key is known (and again if it changes).
    effect(() => {
      const key = this.storageKey();
      if (!key) return;
      untracked(() => {
        const stored = this.readStored(key);
        if (stored) this.sizes.set(stored);
      });
    });
  }

  protected round(n: number): number {
    return Math.round(n);
  }

  /** Sets the start pane's share (the end pane takes the rest), within the bounds, and remembers it. */
  resizeTo(start: number): void {
    const { min, max } = this.bounds();
    const clamped = Math.min(max, Math.max(min, start));
    const next: JuiceSplitSizes = [clamped, 100 - clamped];
    const [a] = this.sizes();
    if (a === clamped) return;
    this.sizes.set(next);
    const key = this.storageKey();
    if (key) {
      try { this.doc.defaultView?.localStorage.setItem(key, JSON.stringify(next)); } catch { /* storage blocked */ }
    }
  }

  protected onKeydown(e: KeyboardEvent): void {
    const vertical = this.orientation() === 'vertical';
    const start = this.sizes()[0];
    const back = vertical ? 'ArrowUp' : 'ArrowLeft';
    const forward = vertical ? 'ArrowDown' : 'ArrowRight';
    switch (e.key) {
      case back: this.resizeTo(start - this.step()); break;
      case forward: this.resizeTo(start + this.step()); break;
      case 'Home': this.resizeTo(this.bounds().min); break;
      case 'End': this.resizeTo(this.bounds().max); break;
      default: return;
    }
    e.preventDefault();
  }

  protected onPointerDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    const separator = e.currentTarget as HTMLElement;
    separator.focus();
    const rect = this.host.getBoundingClientRect();
    const vertical = this.orientation() === 'vertical';
    const move = (ev: PointerEvent) => {
      const length = vertical ? rect.height : rect.width;
      if (length <= 0) return;
      const offset = vertical ? ev.clientY - rect.top : ev.clientX - rect.left;
      this.resizeTo((offset / length) * 100);
    };
    const up = () => {
      this.doc.removeEventListener('pointermove', move);
      this.doc.removeEventListener('pointerup', up);
      this.doc.removeEventListener('pointercancel', up);
    };
    this.doc.addEventListener('pointermove', move);
    this.doc.addEventListener('pointerup', up);
    this.doc.addEventListener('pointercancel', up);
  }

  /** The stored split, when it is one: two finite numbers within the bounds that add up to 100. Anything else is ignored. */
  private readStored(key: string): JuiceSplitSizes | null {
    let raw: string | null = null;
    try { raw = this.doc.defaultView?.localStorage.getItem(key) ?? null; } catch { return null; }
    if (!raw || raw.length > 64) return null;
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return null; }
    if (!Array.isArray(value) || value.length !== 2) return null;
    const [a, b] = value as unknown[];
    const { min, max } = this.bounds();
    if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) return null;
    if (a < min || a > max || Math.abs(a + b - 100) > 0.5) return null;
    return [a, 100 - a];
  }
}
