import { FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, ViewEncapsulation, effect, inject, input, model, output, untracked,
  viewChild,
} from '@angular/core';

/**
 * A panel that slides over the page from one side (`side`: start or end): a modal dialog while open. It traps the focus, closes on
 * Escape and on the backdrop, and gives the focus back to what had it. Two-way: `[(open)]`; `(closed)` fires when it closes itself.
 */
@Component({
  selector: 'juice-side-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    'class': 'juice-side-panel',
    '[class.juice-side-panel--end]': 'side() === "end"',
    '[class.juice-side-panel--sheet]': 'mobile() === "sheet"',
  },
  template: `
    @if (open()) {
      <div class="juice-side-panel__backdrop" (click)="close()"></div>
      <div #panel class="juice-side-panel__panel" role="dialog" aria-modal="true" tabindex="-1"
        [attr.aria-label]="label() || null" (keydown.escape)="onEscape($event)">
        <ng-content />
      </div>
    }
  `,
  styles: `
    .juice-side-panel__backdrop {
      position: fixed; inset: 0; z-index: var(--juice-z-overlay);
      background: color-mix(in srgb, var(--juice-color-overlay, #000) 40%, transparent);
    }
    .juice-side-panel__panel {
      box-sizing: border-box;
      position: fixed; top: 0; bottom: 0; left: 0; z-index: var(--juice-z-modal);
      display: flex; flex-direction: column;
      width: min(var(--juice-sidebar-width), calc(100vw - 3rem));
      overflow: auto;
      background: var(--juice-panel-bg);
      color: var(--juice-panel-fg);
      border-right: 1px solid var(--juice-panel-border);
      box-shadow: var(--juice-shadow-overlay);
    }
    .juice-side-panel--end .juice-side-panel__panel { left: auto; right: 0; border-right: 0; border-left: 1px solid var(--juice-panel-border); }
    .juice-side-panel__panel:focus { outline: none; }
  `,
})
export class JuiceSidePanel {
  readonly open = model(false);
  readonly side = input<'start' | 'end'>('start');
  /**
   * Its form below 768px: 'sheet' (default) fills the screen; 'drawer' stays a panel of at most 320px with the page visible
   * beside it (the navigation menu).
   */
  readonly mobile = input<'sheet' | 'drawer'>('sheet');
  /** The dialog's accessible name. */
  readonly label = input('');
  /** It closed itself: Escape or the backdrop. */
  readonly closed = output<void>();

  private readonly doc = inject(DOCUMENT);
  private readonly traps = inject(FocusTrapFactory);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private trap: FocusTrap | null = null;
  private returnTo: HTMLElement | null = null;

  constructor() {
    effect(() => {
      const el = this.panel()?.nativeElement;
      untracked(() => (el ? this.activate(el) : this.deactivate()));
    });
    inject(DestroyRef).onDestroy(() => this.deactivate());
  }

  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.closed.emit();
  }

  protected onEscape(event: Event): void {
    event.stopPropagation();
    this.close();
  }

  private activate(el: HTMLElement): void {
    if (this.trap) return;
    const active = this.doc.activeElement;
    this.returnTo = active instanceof HTMLElement && active !== this.doc.body ? active : null;
    this.trap = this.traps.create(el);
    this.trap.focusInitialElementWhenReady().then(found => { if (!found) el.focus(); });
  }

  private deactivate(): void {
    if (!this.trap) return;
    this.trap.destroy();
    this.trap = null;
    const target = this.returnTo;
    this.returnTo = null;
    if (target?.isConnected) target.focus();
  }
}
