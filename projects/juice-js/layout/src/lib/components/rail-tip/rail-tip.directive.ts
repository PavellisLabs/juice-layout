import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { ChangeDetectionStrategy, Component, ComponentRef, DestroyRef, Directive, ElementRef, ViewEncapsulation, effect, inject, input, signal } from '@angular/core';

/** The bubble itself: text only, beside the rail. */
@Component({
  selector: 'juice-rail-tip-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'juice-rail-tip', 'aria-hidden': 'true' },
  template: `{{ text() }}`,
  styles: `
    .juice-rail-tip {
      display: block;
      max-width: 16rem;
      padding: var(--juice-space-1) var(--juice-space-2);
      border-radius: var(--juice-radius-md);
      background: var(--juice-color-text);
      color: var(--juice-color-bg);
      font-family: var(--juice-font-sans);
      font-size: var(--juice-text-sm);
      line-height: 1.4;
      pointer-events: none;
    }
  `,
})
export class JuiceRailTipBubble {
  readonly text = signal('');
}

/**
 * The label of a folded (rail) menu entry, beside it, on hover and on keyboard focus; Escape hides it. The entry keeps its own
 * accessible name (the label is in the link as screen-reader text), so the bubble is decorative (`aria-hidden`). Null: no tip.
 */
@Directive({
  selector: '[juiceRailTip]',
  host: {
    '(mouseenter)': 'show()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'onFocus()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
    '(click)': 'hide()',
  },
})
export class JuiceRailTip {
  readonly juiceRailTip = input<string | null | undefined>(null);

  private readonly overlay = inject(Overlay);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private ref: OverlayRef | null = null;
  private bubble: ComponentRef<JuiceRailTipBubble> | null = null;

  constructor() {
    effect(() => { if (!this.juiceRailTip()) this.hide(); });
    inject(DestroyRef).onDestroy(() => this.ref?.dispose());
  }

  protected onFocus(): void {
    if (this.host.matches(':focus-visible') || this.host.querySelector(':focus-visible')) this.show();
  }

  show(): void {
    const text = this.juiceRailTip();
    if (!text) return;
    if (!this.ref) {
      this.ref = this.overlay.create({
        positionStrategy: this.overlay.position().flexibleConnectedTo(this.host).withPositions([
          { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: 8 },
          { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -8 },
        ]),
        scrollStrategy: this.overlay.scrollStrategies.close(),
        panelClass: 'juice-rail-tip-pane',
      });
    }
    if (!this.ref.hasAttached()) this.bubble = this.ref.attach(new ComponentPortal(JuiceRailTipBubble));
    this.bubble?.instance.text.set(text);
    this.bubble?.changeDetectorRef.detectChanges(); // drawn now: it must not lag the pointer
    this.ref.updatePosition();
  }

  hide(): void {
    if (this.ref?.hasAttached()) this.ref.detach();
    this.bubble = null;
  }
}
