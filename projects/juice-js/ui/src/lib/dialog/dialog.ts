import { ComponentType } from '@angular/cdk/overlay';
import { Dialog, DialogConfig, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, Injectable, TemplateRef, ViewEncapsulation, inject } from '@angular/core';
import { loadStyles } from '../core/style-loader';
import { JuiceResponsive } from '../responsive/responsive';

/** The dialog's width on a tablet or desktop: sm 400, md 560, lg 720 (px), never wider than the screen minus its margin. */
export type JuiceDialogSize = 'sm' | 'md' | 'lg';
/**
 * Its form on a phone: `fullscreen` (the default: a form or a long read, with its own header bar), `sheet` (a short choice, from
 * the bottom), or `dialog` (stays centred, for a one-line confirmation).
 */
export type JuiceDialogMobile = 'fullscreen' | 'sheet' | 'dialog';

/**
 * Where it sits on a tablet or desktop: `center` (the default), or `end`, a drawer the height of the page under the header, at the
 * end edge, --juice-drawer-width wide, over a light scrim (a list beside the page, such as the inbox). `size` doesn't apply to a drawer.
 */
export type JuiceDialogPlacement = 'center' | 'end';

export interface JuiceDialogConfig<D = unknown> extends Omit<DialogConfig<D>, 'positionStrategy' | 'width' | 'height' | 'maxWidth' | 'maxHeight'> {
  size?: JuiceDialogSize;
  mobile?: JuiceDialogMobile;
  placement?: JuiceDialogPlacement;
}

/** The dialog styles, added to the document once (the CDK pane lives outside every component). */
@Component({
  selector: 'juice-dialog-styles',
  template: '',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .juice-dialog { --_margin: 2rem; max-width: calc(100vw - 2 * var(--_margin)); }
    .juice-dialog--sm { width: 25rem; }
    .juice-dialog--md { width: 35rem; }
    .juice-dialog--lg { width: 45rem; }
    .juice-dialog.juice-dialog--tablet { --_margin: 1.5rem; }
    .juice-dialog > .cdk-dialog-container {
      box-sizing: border-box;
      display: flex; flex-direction: column;
      width: 100%;
      max-height: calc(100dvh - 2 * var(--_margin));
      overflow: auto;
      overscroll-behavior: contain;
      border: 1px solid var(--juice-panel-border);
      border-radius: var(--juice-radius-lg);
      background: var(--juice-color-surface-raised);
      color: var(--juice-color-text);
      box-shadow: var(--juice-shadow-overlay);
      font-family: var(--juice-font-sans);
      outline: none;
    }
    /* Phone, full screen: the whole visible viewport, clear of the safe areas. */
    .juice-dialog.juice-dialog--fullscreen { width: 100vw; max-width: 100vw; height: 100dvh; }
    .juice-dialog--fullscreen > .cdk-dialog-container {
      height: 100%; max-height: none; border: 0; border-radius: 0; box-shadow: none;
      padding: env(safe-area-inset-top, 0px) env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
    }
    /* Phone, bottom sheet: full width from the bottom edge, rounded on top, a handle, at most 85% of the screen tall. */
    .juice-dialog.juice-dialog--sheet { width: 100vw; max-width: 100vw; }
    .juice-dialog--sheet > .cdk-dialog-container {
      max-height: 85dvh; border-width: 1px 0 0; border-radius: var(--juice-radius-xl) var(--juice-radius-xl) 0 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
    .juice-dialog--sheet > .cdk-dialog-container::before {
      content: ''; flex: none; align-self: center; width: 2.25rem; height: 0.25rem; margin: var(--juice-space-2) 0 0;
      border-radius: var(--juice-radius-full); background: var(--juice-color-border-strong);
    }
    @media (prefers-reduced-motion: no-preference) {
      .juice-dialog--sheet > .cdk-dialog-container { animation: juice-sheet-in var(--juice-duration-slow) var(--juice-ease-standard); }
    }
    @keyframes juice-sheet-in { from { transform: translateY(1.5rem); opacity: 0; } }
    /* Tablet and desktop, drawer: the end edge, under the header, the rest of the height. */
    .juice-dialog.juice-dialog--drawer { width: var(--juice-drawer-width); height: calc(100dvh - var(--juice-header-height)); }
    .juice-dialog--drawer > .cdk-dialog-container {
      height: 100%; max-height: none; border-width: 0; border-inline-start-width: 1px; border-radius: 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
    @media (prefers-reduced-motion: no-preference) {
      .juice-dialog--drawer > .cdk-dialog-container { animation: juice-drawer-in var(--juice-duration-slow) var(--juice-ease-standard); }
    }
    @keyframes juice-drawer-in { from { transform: translateX(100%); } }
    .juice-dialog-backdrop { background: color-mix(in srgb, var(--juice-color-overlay, #000) 40%, transparent); }
    .juice-dialog-backdrop.juice-dialog-backdrop--light { background: var(--juice-drawer-scrim); }
  `,
})
export class JuiceDialogStyles {}

/**
 * Opens a CDK dialog in the workspace's form (JuiceResponsive, the token breakpoints): centred with a 32px margin on a desktop and
 * 24px on a tablet; on a phone full screen, a bottom sheet, or centred (`mobile`). The CDK dialog brings the focus trap, Escape,
 * the backdrop and the focus return; the form is fixed when it opens.
 *
 * ```ts
 * dialog.open(EditRuleComponent, { size: 'md', ariaLabelledBy: 'edit-title' });          // full screen on a phone
 * dialog.open(pickTeamTpl, { size: 'sm', mobile: 'sheet', ariaLabel: 'Route to a team' });
 * ```
 */
@Injectable({ providedIn: 'root' })
export class JuiceDialog {
  private readonly dialog = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly responsive = inject(JuiceResponsive);

  constructor() {
    loadStyles(JuiceDialogStyles);
  }

  open<R = unknown, D = unknown, C = unknown>(content: ComponentType<C> | TemplateRef<C>, config: JuiceDialogConfig<D> = {}): DialogRef<R, C> {
    const { size = 'md', mobile = 'fullscreen', placement = 'center', panelClass, backdropClass, ...rest } = config;
    const onPhone = this.responsive.mobile();
    const form = onPhone ? (mobile !== 'dialog' ? mobile : 'dialog') : placement === 'end' ? 'drawer' : 'dialog';
    const position = this.overlay.position().global();
    if (form === 'fullscreen') position.top('0').left('0');
    else if (form === 'sheet') position.bottom('0').centerHorizontally();
    else if (form === 'drawer') position.top('var(--juice-header-height)').end('0');
    else position.centerHorizontally().centerVertically();
    const classes = ['juice-dialog', `juice-dialog--${size}`, `juice-dialog--${form}`];
    if (this.responsive.tablet()) classes.push('juice-dialog--tablet');
    return this.dialog.open<R, D, C>(content, {
      ...rest,
      positionStrategy: position,
      panelClass: [...classes, ...(Array.isArray(panelClass) ? panelClass : panelClass ? [panelClass] : [])],
      backdropClass: backdropClass ?? (form === 'drawer' ? ['juice-dialog-backdrop', 'juice-dialog-backdrop--light'] : 'juice-dialog-backdrop'),
    } as DialogConfig<D, DialogRef<R, C>>);
  }
}
