import { NgTemplateOutlet } from '@angular/common';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, TemplateRef, ViewEncapsulation, inject, input, signal,
} from '@angular/core';
import { nextId } from '../core/style-loader';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

@Component({
  selector: 'juice-popover-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  host: { class: 'juice-popover', role: 'dialog', tabindex: '-1', '[id]': 'id', '[attr.aria-labelledby]': 'labelledBy()' },
  template: '<ng-container [ngTemplateOutlet]="content()" />',
  styles: `
    .juice-popover {
      display: block; box-sizing: border-box; max-inline-size: min(var(--juice-popover-max-width), calc(100vw - 16px));
      padding: var(--juice-popover-padding); border: 1px solid var(--juice-popover-border); border-radius: var(--juice-popover-radius);
      background: var(--juice-popover-bg); color: var(--juice-popover-fg); box-shadow: var(--juice-popover-shadow);
      font-family: var(--juice-font-sans); font-size: var(--juice-text-sm); outline: none;
    }
    .juice-popover:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: 2px; }
    @media (forced-colors: active) { .juice-popover { border-color: CanvasText; } }
  `,
})
export class JuicePopoverPanel {
  readonly id = nextId('juice-popover');
  readonly content = signal<TemplateRef<unknown> | null>(null);
  readonly labelledBy = signal('');
}

/**
 * Opens a non-modal panel below (or above) the control it is on, with the template's content: `<button juiceButton
 * [juicePopover]="list">3 changes</button>`. Opening moves focus into the panel; Escape or the control closes it and returns focus
 * to the control; a click outside or tabbing out closes it and leaves focus where it went. The panel is named by the control.
 */
@Directive({
  selector: '[juicePopover]',
  host: {
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': 'open()',
    '[attr.aria-controls]': 'open() ? panelId : null',
    '(click)': 'toggle()',
  },
})
export class JuicePopover {
  readonly juicePopover = input.required<TemplateRef<unknown>>();

  protected readonly open = signal(false);
  protected panelId = '';
  private readonly overlay = inject(Overlay);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private ref: OverlayRef | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.ref?.dispose());
  }

  protected toggle(): void {
    if (this.open()) this.close(true);
    else this.show();
  }

  private show(): void {
    if (!this.ref) {
      const position = this.overlay.position().flexibleConnectedTo(this.host).withViewportMargin(8).withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
      ]);
      this.ref = this.overlay.create({ positionStrategy: position, scrollStrategy: this.overlay.scrollStrategies.reposition() });
      this.ref.keydownEvents().subscribe((e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        this.close(true);
      });
      this.ref.outsidePointerEvents().subscribe((e) => {
        if (!this.host.contains(e.target as Node)) this.close(false);
      });
    }
    this.host.id ||= nextId('juice-popover-anchor');
    const panel = this.ref.attach(new ComponentPortal(JuicePopoverPanel));
    panel.instance.content.set(this.juicePopover());
    panel.instance.labelledBy.set(this.host.id);
    panel.changeDetectorRef.detectChanges();
    this.panelId = panel.instance.id;
    this.open.set(true);
    const el = panel.location.nativeElement as HTMLElement;
    el.addEventListener('focusout', (e) => {
      const to = e.relatedTarget as Node | null;
      if (to && !el.contains(to) && to !== this.host) this.close(false);
    });
    (el.querySelector<HTMLElement>(FOCUSABLE) ?? el).focus();
  }

  private close(refocus: boolean): void {
    if (!this.open()) return;
    this.ref!.detach();
    this.open.set(false);
    if (refocus) this.host.focus();
  }
}
