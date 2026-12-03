import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, input, model } from '@angular/core';
import { JuiceIcon } from '@juice-js/icons';

let nextId = 0;

/**
 * The top bar of the shell: brand, search and the toolbar's buttons, left to right. It is the page's banner landmark: a
 * custom element has no implicit role, so without it the brand and toolbar sat outside every landmark (axe `region`).
 */
@Component({
  selector: 'juice-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { 'class': 'juice-header', role: 'banner' },
  template: `<ng-content />`,
  styles: `
    .juice-header {
      box-sizing: border-box;
      display: flex;
      flex: 0 0 auto;
      align-items: center;
      gap: var(--juice-space-2);
      height: var(--juice-header-height);
      padding: 0 var(--juice-header-padding-x);
      border-bottom: 1px solid var(--juice-header-border);
      background: var(--juice-header-bg);
      color: var(--juice-header-fg);
    }
    .juice-header :focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: 2px; }
    .juice-header .juice-header__spacer { flex: 1 1 auto; }
  `,
})
export class JuiceHeader {}

/**
 * The side menu's column. Folded (`collapsed`), it shows icons only; the toggle at its foot names its state with `aria-expanded`.
 * Two-way: `[(collapsed)]`.
 */
@Component({
  selector: 'juice-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceIcon],
  host: {
    'class': 'juice-sidebar',
    '[class.juice-sidebar--collapsed]': 'collapsed()',
    '[attr.id]': 'id',
  },
  template: `
    <div class="juice-sidebar__content"><ng-content /></div>
    <div class="juice-sidebar__footer">
      <ng-content select="[juiceSidebarFooter]" />
      @if (toggle()) {
        <button type="button" class="juice-sidebar__toggle" (click)="collapsed.set(!collapsed())"
          [attr.aria-expanded]="!collapsed()" [attr.aria-controls]="id"
          [attr.aria-label]="collapsed() ? expandLabel() : collapseLabel()" [attr.title]="collapsed() ? expandLabel() : collapseLabel()">
          <juice-icon [name]="collapsed() ? 'panel-left-open' : 'panel-left-close'" [size]="18" />
        </button>
      }
    </div>
  `,
  styles: `
    .juice-sidebar {
      box-sizing: border-box;
      display: flex;
      flex: 0 0 auto;
      flex-direction: column;
      width: var(--juice-sidebar-width);
      height: 100%;
      overflow: hidden;
      border-right: 1px solid var(--juice-sidebar-border);
      background: var(--juice-sidebar-bg);
      color: var(--juice-sidebar-fg);
      transition: width var(--juice-duration-normal) var(--juice-ease-standard);
    }
    .juice-sidebar--collapsed { width: var(--juice-sidebar-collapsed-width); }
    .juice-sidebar__content { flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto; }
    .juice-sidebar__footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--juice-space-1);
      padding: var(--juice-space-2); border-top: 1px solid var(--juice-sidebar-border); }
    .juice-sidebar--collapsed .juice-sidebar__footer { justify-content: center; }
    .juice-sidebar__toggle, .juice-sidebar__footer a {
      display: inline-flex; align-items: center; justify-content: center;
      width: var(--juice-control-height-md); height: var(--juice-control-height-md);
      border: 0; border-radius: var(--juice-radius-md); background: transparent; color: inherit; cursor: pointer;
    }
    .juice-sidebar__toggle:hover, .juice-sidebar__footer a:hover { background: var(--juice-sidebar-item-hover-bg); color: var(--juice-color-text); }
    .juice-sidebar :focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
  `,
})
export class JuiceSidebar {
  /** Folded to icons. */
  readonly collapsed = model(false);
  /** Whether to draw the fold toggle. */
  readonly toggle = input(true, { transform: booleanAttribute });
  readonly collapseLabel = input('Collapse menu');
  readonly expandLabel = input('Expand menu');
  readonly id = `juice-sidebar-${++nextId}`;
}

/** The scrolling page area, padded by the spacing tokens. */
@Component({
  selector: 'juice-content',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { 'class': 'juice-content' },
  template: `<ng-content />`,
  styles: `.juice-content { box-sizing: border-box; display: block; padding: var(--juice-space-4); }`,
})
export class JuiceContent {}
