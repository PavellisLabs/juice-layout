import { Dialog, DialogModule, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { Component, TemplateRef, ViewEncapsulation, inject, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceField, JuiceInput, JuiceOption, JuiceSelect } from '@juice-js/ui';

/**
 * A drawer (a CDK dialog docked to the end edge) holding a select, and a dialog opened from the drawer holding another
 * select: overlays inside overlays. The lists render in the top layer next to their triggers, so they sit above both
 * and follow the theme, accent and density toolbars.
 */
@Component({
  selector: 'juice-nested-overlays-demo',
  imports: [DialogModule, JuiceButton, JuiceField, JuiceInput, JuiceSelect, JuiceOption],
  encapsulation: ViewEncapsulation.None,
  template: `
    <p class="no-lede">Opens a drawer with a select; the drawer opens a dialog with another select.</p>
    <button juiceButton variant="primary" (click)="openDrawer()">Open drawer</button>

    <ng-template #drawer>
      <section class="no-sheet" aria-labelledby="no-drawer-title">
        <h2 id="no-drawer-title" class="no-title">Edit alert rule</h2>
        <juice-field label="Severity" hint="Pages on-call from High up">
          <juice-select placeholder="Choose a severity" value="high">
            <juice-option value="low">Low</juice-option><juice-option value="medium">Medium</juice-option>
            <juice-option value="high">High</juice-option><juice-option value="critical">Critical</juice-option>
          </juice-select>
        </juice-field>
        <juice-field label="Rule name"><input juiceInput value="checkout-api error rate" /></juice-field>
        <div class="no-actions">
          <button juiceButton (click)="openDialog()">Route to a team…</button>
          <button juiceButton variant="ghost" (click)="closeAll()">Close</button>
        </div>
      </section>
    </ng-template>

    <ng-template #dialog let-ref>
      <section class="no-sheet" aria-labelledby="no-dialog-title">
        <h2 id="no-dialog-title" class="no-title">Route alerts</h2>
        <juice-field label="Team">
          <juice-select placeholder="Choose a team">
            <juice-option value="payments">Payments</juice-option><juice-option value="platform">Platform</juice-option>
            <juice-option value="identity">Identity</juice-option><juice-option value="data" disabled>Data (no on-call yet)</juice-option>
          </juice-select>
        </juice-field>
        <div class="no-actions">
          <button juiceButton variant="primary" (click)="ref.close()">Route</button>
          <button juiceButton variant="ghost" (click)="ref.close()">Cancel</button>
        </div>
      </section>
    </ng-template>
  `,
  styles: `
    .no-lede { margin: 0 0 12px; font-size: 14px; color: var(--juice-color-text-muted); font-family: var(--juice-font-sans); }
    .no-panel { background: var(--juice-color-surface-raised); color: var(--juice-color-text); border: 1px solid var(--juice-color-border);
      box-shadow: var(--juice-shadow-3); font-family: var(--juice-font-sans); }
    .no-panel.no-dialog { border-radius: var(--juice-radius-lg); }
    .no-sheet { display: flex; flex-direction: column; gap: 20px; padding: 20px 24px 24px; }
    .no-title { margin: 0; font-size: 16px; font-weight: 600; }
    .no-actions { display: flex; gap: 8px; }
  `,
})
class NestedOverlaysDemo {
  private readonly dialogs = inject(Dialog);
  private readonly overlay = inject(Overlay);
  private readonly drawerTpl = viewChild.required<TemplateRef<unknown>>('drawer');
  private readonly dialogTpl = viewChild.required<TemplateRef<unknown>>('dialog');
  private drawerRef?: DialogRef;

  openDrawer(): void {
    this.drawerRef = this.dialogs.open(this.drawerTpl(), {
      panelClass: ['no-panel', 'no-drawer'],
      positionStrategy: this.overlay.position().global().top('0').right('0'),
      width: '360px',
      height: '100vh',
      ariaLabelledBy: 'no-drawer-title',
    });
  }
  openDialog(): void {
    this.dialogs.open(this.dialogTpl(), { panelClass: ['no-panel', 'no-dialog'], width: '380px', ariaLabelledBy: 'no-dialog-title' });
  }
  closeAll(): void {
    this.dialogs.closeAll();
    this.drawerRef = undefined;
  }
}

const meta: Meta = {
  title: 'UI/Overlays',
  decorators: [moduleMetadata({ imports: [NestedOverlaysDemo] })],
};
export default meta;

/** Drawer → dialog → select, all open: the lists sit above every layer and match the theme toolbar. */
export const Nested: StoryObj = {
  parameters: { layout: 'padded' },
  play: async ({ canvasElement }) => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const down = (t: HTMLElement) => {
      t.focus();
      const e = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
      Object.defineProperty(e, 'keyCode', { get: () => 40 });
      t.dispatchEvent(e);
    };
    (canvasElement.querySelector('button') as HTMLButtonElement).click();
    await wait(200);
    const drawer = document.querySelector('.no-drawer') as HTMLElement;
    (Array.from(drawer.querySelectorAll('button')).find((b) => /Route to/.test(b.textContent ?? '')) as HTMLButtonElement).click();
    await wait(200);
    const dialog = document.querySelector('.no-dialog') as HTMLElement;
    down(dialog.querySelector('.juice-select__trigger') as HTMLElement);
  },
  render: () => ({ template: `<juice-nested-overlays-demo />` }),
};
