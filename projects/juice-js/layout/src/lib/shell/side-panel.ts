import { FocusTrap, FocusTrapFactory } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy, Component, DOCUMENT, DestroyRef, ElementRef, ViewEncapsulation, effect, inject, input, model, numberAttribute, output,
  untracked, viewChild,
} from '@angular/core';
import { JuiceResponsive } from '@juice-js/ui';

/**
 * A panel that slides over the page from one side (`side`: start or end): a modal dialog while open. It traps the focus, closes on
 * Escape and on the backdrop, and gives the focus back to what had it. Two-way: `[(open)]`; `(closed)` fires when it closes itself.
 *
 * Its size follows the workspace (JuiceResponsive, the token breakpoints): `width` px on a desktop (at most 480), at most 80% of the
 * screen on a tablet, and on a phone either the full screen (`mobile="sheet"`, the default) or a drawer of at most 320px with the
 * page beside it (`mobile="drawer"`, the navigation menu). Its height is the visible viewport (dvh) and it keeps clear of the
 * safe areas (notch, home indicator).
 */
@Component({
  selector: 'juice-side-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    'class': 'juice-side-panel',
    '[class.juice-side-panel--end]': 'side() === "end"',
    '[class.juice-side-panel--sheet]': 'mobile() === "sheet"',
    '[class.juice-side-panel--on-mobile]': 'responsive.mobile()',
    '[class.juice-side-panel--on-tablet]': 'responsive.tablet()',
    '[style.--juice-side-panel-width.px]': 'width()',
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
      position: fixed; top: 0; left: 0; z-index: var(--juice-z-modal);
      display: flex; flex-direction: column;
      width: min(var(--juice-side-panel-width, 360px), 480px, 100vw);
      height: 100vh;
      height: 100dvh;
      padding-top: env(safe-area-inset-top, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px);
      overflow: auto;
      overscroll-behavior: contain;
      background: var(--juice-panel-bg);
      color: var(--juice-panel-fg);
      border-right: 1px solid var(--juice-panel-border);
      box-shadow: var(--juice-shadow-overlay);
    }
    .juice-side-panel--end .juice-side-panel__panel { left: auto; right: 0; border-right: 0; border-left: 1px solid var(--juice-panel-border); }
    .juice-side-panel__panel:focus { outline: none; }
    /* Tablet: never more than 80% of the screen. */
    .juice-side-panel--on-tablet .juice-side-panel__panel { width: min(var(--juice-side-panel-width, 360px), 480px, 80vw); }
    /* Phone, sheet: the whole screen, clear of the safe areas on the sides too. */
    .juice-side-panel--on-mobile.juice-side-panel--sheet .juice-side-panel__panel {
      width: 100vw; border: 0;
      padding-left: env(safe-area-inset-left, 0px); padding-right: env(safe-area-inset-right, 0px);
    }
    /* Phone, drawer: a column with the page still in view beside it. */
    .juice-side-panel--on-mobile:not(.juice-side-panel--sheet) .juice-side-panel__panel { width: min(320px, calc(100vw - 48px)); }
  `,
})
export class JuiceSidePanel {
  readonly open = model(false);
  readonly side = input<'start' | 'end'>('start');
  /** Its width on a desktop, in px (at most 480; a tablet caps it at 80% of the screen). Default 360. */
  readonly width = input(360, { transform: numberAttribute });
  protected readonly responsive = inject(JuiceResponsive);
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
    // No scroll: content moved in (a detail layout switching to its drawer) keeps its scroll position.
    this.trap.focusInitialElementWhenReady({ preventScroll: true }).then(found => { if (!found) el.focus({ preventScroll: true }); });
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
