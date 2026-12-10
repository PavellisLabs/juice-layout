import { AriaDescriber } from '@angular/cdk/a11y';
import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy, Component, ComponentRef, DOCUMENT, DestroyRef, Directive, ElementRef, ViewEncapsulation, booleanAttribute, effect,
  inject, input, numberAttribute, signal, untracked,
} from '@angular/core';

/** Flips to the other side when there is no room; start and end follow the text direction. */
export type JuiceTooltipPosition = 'above' | 'below' | 'start' | 'end';

const GAP = 6;
const POSITIONS: Record<JuiceTooltipPosition, ConnectedPosition[]> = {
  above: [
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -GAP },
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: GAP },
  ],
  below: [
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: GAP },
    { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -GAP },
  ],
  start: [
    { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -GAP },
    { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: GAP },
  ],
  end: [
    { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: GAP },
    { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -GAP },
  ],
};

@Component({
  selector: 'juice-tooltip-bubble',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { class: 'juice-tooltip', 'aria-hidden': 'true' },
  template: '{{ text() }}',
  styles: `
    .juice-tooltip {
      display: block;
      box-sizing: border-box;
      max-width: min(18rem, calc(100vw - 16px));
      padding: var(--juice-space-1) var(--juice-space-2);
      border-radius: var(--juice-radius-md);
      background: var(--juice-color-text);
      color: var(--juice-color-bg);
      font-family: var(--juice-font-sans);
      font-size: var(--juice-text-sm);
      line-height: 1.4;
      overflow-wrap: break-word;
      box-shadow: var(--juice-shadow-2);
      animation: juice-tooltip-in var(--juice-duration-fast) var(--juice-ease-standard);
    }
    @keyframes juice-tooltip-in { from { opacity: 0; } }
    @media (forced-colors: active) { .juice-tooltip { border: 1px solid CanvasText; } }
  `,
})
export class JuiceTooltipBubble {
  readonly text = signal('');
}

/**
 * A short label beside a control: on hover, keyboard focus or a touch long-press (WCAG 1.4.13: dismissible, hoverable, persistent).
 * Screen readers get it as the control's description. Touch users rarely see it, so never put essential information only here.
 */
@Directive({
  selector: '[juiceTooltip]',
  host: {
    '(mouseenter)': 'schedule(true, showDelay())',
    '(mouseleave)': 'schedule(false, hideDelay())',
    '(focusin)': 'onFocus()',
    '(focusout)': 'schedule(false, 0)',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerUp($event)',
  },
})
export class JuiceTooltip {
  readonly juiceTooltip = input<string | null | undefined>('');
  readonly juiceTooltipPosition = input<JuiceTooltipPosition>('above');
  readonly juiceTooltipDisabled = input(false, { transform: booleanAttribute });
  readonly showDelay = input(400, { alias: 'juiceTooltipShowDelay', transform: numberAttribute });
  readonly hideDelay = input(100, { alias: 'juiceTooltipHideDelay', transform: numberAttribute });

  private readonly overlay = inject(Overlay);
  private readonly describer = inject(AriaDescriber);
  private readonly doc = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private ref: OverlayRef | null = null;
  private bubble: ComponentRef<JuiceTooltipBubble> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pressTimer: ReturnType<typeof setTimeout> | null = null;
  private described = '';
  private overBubble = false;
  private pressShownAt = 0;
  private readonly visible = signal(false);
  /** For a host directive (JuiceTruncate): text read only when the tooltip is about to show, used when `juiceTooltip` is empty. Not a description. */
  overflowText: (() => string) | null = null;
  private readonly onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.visible()) {
      e.stopPropagation();
      this.hide();
    }
  };

  constructor() {
    effect(() => {
      const text = (this.juiceTooltip() ?? '').trim();
      const disabled = this.juiceTooltipDisabled();
      untracked(() => {
        if (this.described) this.describer.removeDescription(this.host, this.described);
        this.described = disabled ? '' : text;
        if (this.described) this.describer.describe(this.host, this.described);
        if (!this.described) this.hide();
        else this.bubble?.instance.text.set(this.described);
      });
    });
    // A long-press to read the tooltip must not also press the control: swallow the click that follows its release.
    const onClick = (e: MouseEvent) => {
      if (!this.pressShownAt) return;
      const recent = Date.now() - this.pressShownAt < 1500;
      this.pressShownAt = 0;
      if (recent) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    this.host.addEventListener('click', onClick, true);
    // Else iOS shows its context menu over the tooltip on a long-press.
    this.host.style.setProperty('-webkit-touch-callout', 'none');
    inject(DestroyRef).onDestroy(() => {
      this.doc.removeEventListener('keydown', this.onKey, true);
      this.host.removeEventListener('click', onClick, true);
      this.clearTimers();
      if (this.described) this.describer.removeDescription(this.host, this.described);
      this.ref?.dispose();
    });
  }

  private show(): void {
    this.clearTimers();
    const text = this.described || this.overflowText?.() || '';
    if (!text || this.visible()) return;
    if (!this.ref) {
      const position = this.overlay.position().flexibleConnectedTo(this.host)
        .withPositions(POSITIONS[this.juiceTooltipPosition()])
        .withViewportMargin(8)
        .withPopoverLocation('inline');
      this.ref = this.overlay.create({ positionStrategy: position, scrollStrategy: this.overlay.scrollStrategies.reposition(), usePopover: true, panelClass: 'juice-tooltip-pane' });
    }
    if (!this.ref.hasAttached()) {
      this.bubble = this.ref.attach(new ComponentPortal(JuiceTooltipBubble));
      // Hoverable (WCAG 1.4.13): moving onto the bubble keeps it open.
      const el = this.bubble.location.nativeElement as HTMLElement;
      el.addEventListener('mouseenter', () => { this.overBubble = true; this.clearTimers(); });
      el.addEventListener('mouseleave', () => { this.overBubble = false; this.schedule(false, this.hideDelay()); });
    }
    this.bubble!.instance.text.set(text);
    this.bubble!.changeDetectorRef.detectChanges();
    this.ref.updatePosition();
    this.visible.set(true);
    // Escape listens only while shown: a table of truncated cells must not add a document listener per cell.
    this.doc.addEventListener('keydown', this.onKey, true);
  }

  private hide(): void {
    this.clearTimers();
    if (this.ref?.hasAttached()) this.ref.detach();
    this.bubble = null;
    this.overBubble = false;
    this.visible.set(false);
    this.doc.removeEventListener('keydown', this.onKey, true);
  }

  protected schedule(show: boolean, delay: number): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (show && this.juiceTooltipDisabled()) return;
    if (!show && this.overBubble) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (show) this.show();
      else if (!this.overBubble) this.hide();
    }, delay);
  }

  protected onFocus(): void {
    // Keyboard focus only, not the focus a mouse click gives.
    if (this.host.matches(':focus-visible') || this.host.querySelector(':focus-visible')) this.show();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'touch' || this.juiceTooltipDisabled()) return;
    this.pressShownAt = 0;
    this.pressTimer = setTimeout(() => {
      this.pressTimer = null;
      this.show();
      if (this.visible()) this.pressShownAt = Date.now();
    }, 500);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (event.pointerType !== 'touch') return;
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.pressTimer = null;
    if (this.visible()) this.schedule(false, 1500); // long enough to read
  }

  private clearTimers(): void {
    if (this.timer) clearTimeout(this.timer);
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.timer = null;
    this.pressTimer = null;
  }
}
