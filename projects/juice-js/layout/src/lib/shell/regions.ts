import { FocusTrapFactory } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy, Component, DOCUMENT, ElementRef, ViewEncapsulation, booleanAttribute, effect, inject, input, model, viewChild,
} from '@angular/core';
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
      padding-inline: max(var(--juice-header-padding-x), env(safe-area-inset-left, 0px)) max(var(--juice-header-padding-x), env(safe-area-inset-right, 0px));
      min-width: 0;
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
 * The side menu's column. Folded (`collapsed`), it shows icons only (the rail); the toggle at its foot names its state with
 * `aria-expanded`. Two-way: `[(collapsed)]`.
 *
 * With `overlay` (the tablet workspace) the rail keeps its place and unfolding draws the full menu over the content instead of
 * pushing it: a scrim behind it, the focus kept inside, Escape or a click outside folds it again and the focus goes back to the toggle.
 */
@Component({
  selector: 'juice-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceIcon],
  host: {
    'class': 'juice-sidebar',
    '[class.juice-sidebar--collapsed]': 'collapsed()',
    '[class.juice-sidebar--overlay]': 'overlay()',
    '[class.juice-sidebar--floating]': 'overlay() && !collapsed()',
    '[attr.id]': 'id',
  },
  template: `
    @if (overlay() && !collapsed()) {
      <div class="juice-sidebar__scrim" (click)="fold()" aria-hidden="true"></div>
    }
    <div class="juice-sidebar__panel">
    <div class="juice-sidebar__content"><ng-content /></div>
    <div class="juice-sidebar__footer">
      <ng-content select="[juiceSidebarFooter]" />
      @if (toggle()) {
        <button #toggleButton type="button" class="juice-sidebar__toggle" (click)="collapsed.set(!collapsed())"
          [attr.aria-expanded]="!collapsed()" [attr.aria-controls]="id"
          [attr.aria-label]="collapsed() ? expandLabel() : collapseLabel()" [attr.title]="collapsed() ? expandLabel() : collapseLabel()">
          <juice-icon [name]="collapsed() ? 'panel-left-open' : 'panel-left-close'" [size]="18" />
        </button>
      }
    </div>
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
      position: relative;
      border-right: 1px solid var(--juice-sidebar-border);
      background: var(--juice-sidebar-bg);
      color: var(--juice-sidebar-fg);
      transition: width var(--juice-duration-normal) var(--juice-ease-standard);
    }
    .juice-sidebar--collapsed { width: var(--juice-sidebar-collapsed-width); }
    .juice-sidebar__panel { display: flex; flex-direction: column; width: 100%; height: 100%; min-height: 0; background: inherit; }
    /* Tablet: the rail holds its place; unfolded, the panel floats over the content at full width. */
    .juice-sidebar--overlay { width: var(--juice-sidebar-collapsed-width); overflow: visible; z-index: var(--juice-z-overlay); transition: none; }
    .juice-sidebar--floating > .juice-sidebar__panel {
      position: absolute; inset: 0 auto 0 0; z-index: 1; width: var(--juice-sidebar-width);
      border-right: 1px solid var(--juice-sidebar-border); box-shadow: var(--juice-shadow-overlay);
    }
    .juice-sidebar__scrim { position: fixed; inset: 0; background: color-mix(in srgb, var(--juice-color-overlay, #000) 24%, transparent); }
    .juice-sidebar__content { flex: 1 1 auto; min-height: 0; overflow-x: hidden; overflow-y: auto; }
    .juice-sidebar__footer { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--juice-space-1);
      padding: var(--juice-space-2); border-top: 1px solid var(--juice-sidebar-border); }
    .juice-sidebar--collapsed .juice-sidebar__footer { justify-content: center; }
    .juice-sidebar__toggle, .juice-sidebar__footer a {
      display: inline-flex; align-items: center; justify-content: center;
      width: max(var(--juice-control-height-md), var(--juice-target-size)); height: max(var(--juice-control-height-md), var(--juice-target-size));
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
  /** Unfolds over the content instead of beside it (the tablet rail). */
  readonly overlay = input(false, { transform: booleanAttribute });
  readonly id = `juice-sidebar-${++nextId}`;

  private readonly toggleButton = viewChild<ElementRef<HTMLButtonElement>>('toggleButton');

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const traps = inject(FocusTrapFactory);
    const doc = inject(DOCUMENT);
    // While it floats over the page, as a modal panel would: Tab stays in it and Escape folds it wherever the focus is.
    effect((onCleanup) => {
      if (!this.overlay() || this.collapsed()) return;
      const trap = traps.create(host.querySelector<HTMLElement>('.juice-sidebar__panel')!);
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        this.fold();
      };
      doc.addEventListener('keydown', onKey, true);
      onCleanup(() => {
        trap.destroy();
        doc.removeEventListener('keydown', onKey, true);
      });
    });
  }

  /** Folds a floating menu and gives the focus back to its toggle. */
  fold(): void {
    if (this.collapsed()) return;
    this.collapsed.set(true);
    this.toggleButton()?.nativeElement.focus();
  }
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
