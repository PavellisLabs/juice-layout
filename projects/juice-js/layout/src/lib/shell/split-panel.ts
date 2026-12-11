import {
  ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, effect,
  inject, input, model, numberAttribute, signal, untracked,
} from '@angular/core';

/** The two panes' shares of the split, in percent: `[start, end]`, adding up to 100. */
export type JuiceSplitSizes = readonly [number, number];

/**
 * Two panes side by side (`orientation="horizontal"`, the default) or one above the other (`vertical`), with a separator between them
 * that resizes them (the WAI-ARIA window splitter): dragged, or with the arrow keys (`step` percent, mirrored right to left), Home and
 * End; Shift with an arrow moves twice as far. Double-click or Enter puts back the sizes at first render. Each pane keeps at least `min`
 * percent and `minSize` pixels: on a narrow split the panes show within those bounds, and `sizes` keeps the asked-for split for when
 * there is room again. Two-way: `[(sizes)]`.
 * With `storageKey`, the sizes are remembered in this browser (to 0.1 percent) when a drag or a key press ends; a stored value that is not a valid split
 * is ignored. `stacked` puts the panes one after the other at full size, with no separator: for a layout too narrow to split.
 *
 * ```html
 * <juice-split-panel storageKey="orders.split" controls="orders-list" [stacked]="narrow()" [(sizes)]="sizes">
 *   <section juiceSplitStart id="orders-list">…</section>
 *   <section juiceSplitEnd>…</section>
 * </juice-split-panel>
 * ```
 */
@Component({
  selector: 'juice-split-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    'class': 'juice-split-panel',
    '[class.juice-split-panel--vertical]': 'orientation() === "vertical"',
    '[class.juice-split-panel--stacked]': 'stacked()',
  },
  template: `
    <div class="juice-split-panel__pane" [style.flex-basis]="basis(0)"><ng-content select="[juiceSplitStart]" /></div>
    <div class="juice-split-panel__separator" role="separator" tabindex="0" [class.juice-split-panel__separator--keyboard]="keyboard()"
      [attr.aria-orientation]="orientation() === 'vertical' ? 'horizontal' : 'vertical'"
      [attr.aria-valuenow]="round(shown())" [attr.aria-valuetext]="round(shown()) + '%'"
      [attr.aria-valuemin]="bounds().min" [attr.aria-valuemax]="bounds().max"
      [attr.aria-label]="label()" [attr.aria-controls]="controls()"
      (keydown)="onKeydown($event)" (keyup)="save()" (pointerdown)="onPointerDown($event)" (dblclick)="reset()"></div>
    <div class="juice-split-panel__pane" [style.flex-basis]="basis(1)"><ng-content select="[juiceSplitEnd]" /></div>
  `,
  styles: `
    .juice-split-panel { display: flex; width: 100%; height: 100%; min-width: 0; min-height: 0; }
    .juice-split-panel--vertical, .juice-split-panel--stacked { flex-direction: column; }
    .juice-split-panel__pane { flex-grow: 0; flex-shrink: 0; min-width: 0; min-height: 0; overflow: auto; }
    .juice-split-panel--stacked > .juice-split-panel__pane { flex: none; overflow: visible; }
    .juice-split-panel--stacked > .juice-split-panel__separator { display: none; }
    /* A sunken band, edged on both sides, with three dots in its middle (::before): tinted on hover, accent edges and dots while
       dragging. Only colours change between states, never sizes. */
    .juice-split-panel__separator {
      --_edge: var(--juice-color-border); --_dot: var(--juice-panel-resize-handle);
      position: relative; flex: 0 0 var(--juice-panel-separator-size); cursor: col-resize; touch-action: none;
      background: var(--juice-color-surface-sunken); box-shadow: inset 1px 0 var(--_edge), inset -1px 0 var(--_edge);
      transition: background-color var(--juice-duration-fast) var(--juice-ease-standard);
    }
    .juice-split-panel__separator::before {
      content: ''; position: absolute; top: 50%; left: 50%; width: 4px; height: 20px; transform: translate(-50%, -50%);
      background: radial-gradient(circle, var(--_dot) 1.25px, transparent 1.75px) center / 100% 7px repeat-y;
    }
    /* The hit area is never narrower than --juice-target-size (24px with a mouse, 44px with touch); the band stays thin. */
    .juice-split-panel__separator::after {
      content: ''; position: absolute; top: 0; bottom: 0; left: 50%;
      width: max(100%, var(--juice-target-size)); transform: translateX(-50%);
    }
    .juice-split-panel--vertical > .juice-split-panel__separator {
      cursor: row-resize; box-shadow: inset 0 1px var(--_edge), inset 0 -1px var(--_edge);
    }
    .juice-split-panel--vertical > .juice-split-panel__separator::before { width: 20px; height: 4px; background-size: 7px 100%; background-repeat: repeat-x; }
    .juice-split-panel--vertical > .juice-split-panel__separator::after {
      top: 50%; bottom: auto; left: 0; right: 0; width: auto; height: max(100%, var(--juice-target-size)); transform: translateY(-50%);
    }
    .juice-split-panel__separator:is(:hover, :focus-visible, .juice-split-panel__separator--keyboard:focus, :active) { --_dot: var(--juice-color-accent); }
    .juice-split-panel__separator:is(:hover, :active) { background-color: var(--juice-color-accent-subtle); }
    .juice-split-panel__separator:active { --_edge: var(--juice-color-accent); }
    /* The ring goes outside the band (above the panes), apart from the drag's accent edges and clear of the dots. A press focuses
       without it; a key then brings it (--keyboard), as a browser does not turn :focus-visible on for an element already focused. */
    .juice-split-panel__separator:is(:focus-visible, .juice-split-panel__separator--keyboard:focus) { z-index: 1; outline: 2px solid var(--juice-color-focus-ring); outline-offset: 2px; }
  `,
})
export class JuiceSplitPanel {
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** The asked-for split. On a split too narrow for `min`/`minSize` the panes (and aria-valuenow) show it clamped; this keeps it. */
  readonly sizes = model<JuiceSplitSizes>([50, 50]);
  /** The smallest share of either pane, in percent (0 to 50). */
  readonly min = input(10, { transform: numberAttribute });
  /** The smallest size of either pane, in pixels (0: none). */
  readonly minSize = input(0, { transform: numberAttribute });
  /** How far an arrow key moves the separator, in percent (twice as far with Shift). */
  readonly step = input(5, { transform: numberAttribute });
  /** Remembers the sizes in localStorage under this key. */
  readonly storageKey = input<string | null>(null);
  /** The separator's accessible name. */
  readonly label = input('Resize panes');
  /** The start pane's id, for the separator's aria-controls. */
  readonly controls = input<string | null>(null);
  /** The panes one after the other at full size, with no separator, nothing resized and nothing stored. */
  readonly stacked = input(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  /** The sizes it started with, before any stored ones: what double-click and Enter put back. */
  private initial?: JuiceSplitSizes;
  /** Resized since the last save: a key press that moved nothing (Tab arriving) stores nothing. */
  private changed = false;
  /** Moved by a key since the last press: shows the focus ring that a press leaves off. */
  protected readonly keyboard = signal(false);

  /** The length the panes share (the host's, less the separator), once rendered: for `minSize`. */
  private readonly extent = signal(0);

  protected readonly bounds = computed(() => {
    const percent = Number.isFinite(this.min()) ? this.min() : 10;
    const pixels = this.extent() > 0 && this.minSize() > 0 ? (this.minSize() / this.extent()) * 100 : 0;
    const min = Math.round(Math.min(50, Math.max(0, percent, pixels)) * 10) / 10;
    return { min, max: 100 - min };
  });

  /** The start pane's share as shown: the asked-for one within the bounds. */
  protected readonly shown = computed(() => Math.min(this.bounds().max, Math.max(this.bounds().min, this.sizes()[0])));

  constructor() {
    // The stored sizes, once the key is known (and again if it changes).
    effect(() => {
      const key = this.storageKey();
      untracked(() => {
        this.initial ??= this.sizes();
        const stored = key ? this.readStored(key) : null;
        if (stored) this.sizes.set(stored);
      });
    });
    afterNextRender(() => {
      const view = this.doc.defaultView;
      if (!view || typeof view.ResizeObserver === 'undefined') return;
      const separator = this.host.querySelector<HTMLElement>(':scope > .juice-split-panel__separator');
      const resized = new view.ResizeObserver(() => {
        const vertical = this.orientation() === 'vertical';
        const own = separator ? (vertical ? separator.offsetHeight : separator.offsetWidth) : 0;
        this.extent.set(Math.max(0, (vertical ? this.host.clientHeight : this.host.clientWidth) - own));
      });
      resized.observe(this.host);
      this.destroyRef.onDestroy(() => resized.disconnect());
    });
  }

  /** To 0.1, as the bounds are: a value clamped to a pixel floor stays within aria-valuemin and aria-valuemax. */
  protected round(n: number): number {
    return Math.round(n * 10) / 10;
  }

  /** A pane's flex-basis: its share less half the separator; none when stacked. */
  protected basis(pane: 0 | 1): string | null {
    if (this.stacked()) return null;
    return `calc(${pane === 0 ? this.shown() : 100 - this.shown()}% - var(--juice-panel-separator-size) / 2)`;
  }

  /** Sets the start pane's share (the end pane takes the rest), within the bounds and to 0.1 percent. `save()` remembers it. */
  resizeTo(start: number): void {
    const { min, max } = this.bounds();
    const clamped = Math.round(Math.min(max, Math.max(min, start)) * 10) / 10;
    if (this.sizes()[0] === clamped) return;
    this.sizes.set([clamped, 100 - clamped]);
    this.changed = true;
  }

  /** Remembers the sizes under `storageKey`, if they changed since the last save. */
  protected save(): void {
    const key = this.storageKey();
    if (!key || this.stacked() || !this.changed) return;
    this.changed = false;
    try { this.doc.defaultView?.localStorage.setItem(key, JSON.stringify(this.sizes())); } catch { /* storage blocked */ }
  }

  /** Puts back the sizes it started with, and remembers them. */
  protected reset(): void {
    this.resizeTo((this.initial ?? [50, 50])[0]);
    this.save();
  }

  protected onKeydown(e: KeyboardEvent): void {
    const vertical = this.orientation() === 'vertical';
    // Right to left, the start pane is on the right: Left grows it.
    const rtl = !vertical && getComputedStyle(this.host).direction === 'rtl';
    const start = this.shown(), step = e.shiftKey ? this.step() * 2 : this.step();
    const back = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
    const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
    switch (e.key) {
      case back: this.resizeTo(start - step); break;
      case forward: this.resizeTo(start + step); break;
      case 'Home': this.resizeTo(this.bounds().min); break;
      case 'End': this.resizeTo(this.bounds().max); break;
      case 'Enter': this.reset(); break;
      default: return;
    }
    e.preventDefault();
    this.keyboard.set(true);
  }

  protected onPointerDown(e: PointerEvent): void {
    if (e.button !== 0) return;
    e.preventDefault();
    const separator = e.currentTarget as HTMLElement;
    separator.focus({ focusVisible: false }); // the keyboard ring only for the keyboard: a press shows the drag colours instead
    this.keyboard.set(false);
    try { separator.setPointerCapture(e.pointerId); } catch { /* not an active pointer (a synthetic event) */ }
    const vertical = this.orientation() === 'vertical';
    const rtl = !vertical && getComputedStyle(this.host).direction === 'rtl';
    // The panes share the host's content box less the separator.
    const rect = this.host.getBoundingClientRect();
    const own = vertical ? separator.offsetHeight : separator.offsetWidth;
    const length = (vertical ? rect.height : rect.width) - own;
    const move = (ev: PointerEvent) => {
      if (length <= 0) return;
      const offset = vertical ? ev.clientY - rect.top : rtl ? rect.right - ev.clientX : ev.clientX - rect.left;
      this.resizeTo(((offset - own / 2) / length) * 100);
    };
    const up = () => {
      separator.removeEventListener('pointermove', move);
      separator.removeEventListener('pointerup', up);
      separator.removeEventListener('pointercancel', up);
      this.save();
    };
    separator.addEventListener('pointermove', move);
    separator.addEventListener('pointerup', up);
    separator.addEventListener('pointercancel', up);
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
