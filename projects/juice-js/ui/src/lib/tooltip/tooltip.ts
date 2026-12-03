import { AriaDescriber } from '@angular/cdk/a11y';
import { ConnectedPosition, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy, Component, ComponentRef, DOCUMENT, DestroyRef, Directive, ElementRef, ViewEncapsulation, booleanAttribute, effect,
  inject, input, numberAttribute, signal, untracked,
} from '@angular/core';

/** Where the tooltip sits; it flips to the other side when there is no room. Start and end follow the text direction. */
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

/** The bubble: inverted surface, small text, wraps at 18rem. Hovering it keeps it open (WCAG 1.4.13 hoverable). */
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
 * A short text label for a control, shown beside it: after a short hover, at once on keyboard focus, and on a touch long-press. It
 * follows WCAG 1.4.13: Escape dismisses it without moving the focus, the pointer can move onto it without it closing, and it stays
 * until the hover or focus ends. Screen readers get the text as the control's description (aria-describedby); the bubble itself is
 * hidden from them. Never put essential information only in a tooltip: touch users rarely see it. The bubble renders in the top
 * layer next to the control, so it is never clipped and follows the region's theme.
 *
 * ```html
 * <button juiceIconButton aria-label="Mute" juiceTooltip="Mute alerts for an hour">…</button>
 * ```
 */
@Directive({
  selector: '[juiceTooltip]',
  exportAs: 'juiceTooltip',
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
  /** The tooltip's text; empty shows nothing. */
  readonly juiceTooltip = input<string | null | undefined>('');
  readonly juiceTooltipPosition = input<JuiceTooltipPosition>('above');
  readonly juiceTooltipDisabled = input(false, { transform: booleanAttribute });
  /** Milliseconds before a hover shows it, and before leaving hides it. */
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
  /** The pointer is on the bubble: it stays open (WCAG 1.4.13 hoverable). */
  private overBubble = false;
  /** When a touch long-press last showed the bubble: the click that follows its release is not the control's action. */
  private pressShownAt = 0;
  /** Whether the bubble is on screen. */
  readonly visible = signal(false);

  constructor() {
    // The text is the control's description for screen readers, whether or not the bubble shows.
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && this.visible()) {
        e.stopPropagation();
        this.hide();
      }
    };
    this.doc.addEventListener('keydown', onKey, true);
    // A long-press to learn what a control does must not also press it: the click after the release is swallowed, before the
    // control's own listeners (capture), once and only shortly after.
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
    // iOS would show its link and image menu over the tooltip on a long-press.
    this.host.style.setProperty('-webkit-touch-callout', 'none');
    inject(DestroyRef).onDestroy(() => {
      this.doc.removeEventListener('keydown', onKey, true);
      this.host.removeEventListener('click', onClick, true);
      this.clearTimers();
      if (this.described) this.describer.removeDescription(this.host, this.described);
      this.ref?.dispose();
    });
  }

  /** Shows the tooltip now (also for code: a demo, a first-run hint). */
  show(): void {
    this.clearTimers();
    const text = this.described;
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
      // Moving onto the bubble keeps it open; leaving it hides it like leaving the control (hoverable).
      const el = this.bubble.location.nativeElement as HTMLElement;
      el.addEventListener('mouseenter', () => { this.overBubble = true; this.clearTimers(); });
      el.addEventListener('mouseleave', () => { this.overBubble = false; this.schedule(false, this.hideDelay()); });
    }
    this.bubble!.instance.text.set(text);
    this.bubble!.changeDetectorRef.detectChanges();
    this.ref.updatePosition();
    this.visible.set(true);
  }

  hide(): void {
    this.clearTimers();
    if (this.ref?.hasAttached()) this.ref.detach();
    this.bubble = null;
    this.overBubble = false;
    this.visible.set(false);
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
    // Keyboard focus shows it at once; a mouse click that focuses the control does not.
    if (this.host.matches(':focus-visible') || this.host.querySelector(':focus-visible')) this.show();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.pointerType !== 'touch' || this.juiceTooltipDisabled()) return;
    this.pressShownAt = 0;
    this.pressTimer = setTimeout(() => {
      this.pressTimer = null;
      this.show();
      if (this.visible()) this.pressShownAt = Date.now();
    }, 500); // a long-press shows it
  }

  protected onPointerUp(event: PointerEvent): void {
    if (event.pointerType !== 'touch') return;
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.pressTimer = null;
    if (this.visible()) this.schedule(false, 1500); // then it stays long enough to read
  }

  private clearTimers(): void {
    if (this.timer) clearTimeout(this.timer);
    if (this.pressTimer) clearTimeout(this.pressTimer);
    this.timer = null;
    this.pressTimer = null;
  }
}
