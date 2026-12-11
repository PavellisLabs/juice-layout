import { DialogModule, DialogRef } from '@angular/cdk/dialog';
import { Component, TemplateRef, ViewEncapsulation, inject, viewChild } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceDialog, JuiceField, JuiceInput, JuiceOption, JuiceSelect } from '@juice-js/ui';

/**
 * JuiceDialog in its three forms. A form opens centred on a tablet or desktop and full screen on a phone; a short choice opens as a
 * bottom sheet on a phone. Switch the viewport toolbar to compare.
 */
@Component({
  selector: 'juice-dialog-demo',
  imports: [DialogModule, JuiceButton, JuiceField, JuiceInput, JuiceSelect, JuiceOption],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="dd-actions">
      <button juiceButton variant="primary" data-testid="open-form" (click)="openForm()">Edit alert rule</button>
      <button juiceButton data-testid="open-sheet" (click)="openSheet()">Route to a team…</button>
    </div>

    <ng-template #form let-ref>
      <header class="dd-bar">
        <h2 id="dd-form-title" class="dd-title">Edit alert rule</h2>
        <button juiceButton variant="ghost" size="sm" (click)="ref.close()">Close</button>
      </header>
      <div class="dd-body">
        <juice-field label="Rule name"><input juiceInput value="checkout-api error rate" /></juice-field>
        <juice-field label="Severity" hint="Pages on-call from High up">
          <juice-select value="high">
            <juice-option value="low">Low</juice-option><juice-option value="medium">Medium</juice-option>
            <juice-option value="high">High</juice-option><juice-option value="critical">Critical</juice-option>
          </juice-select>
        </juice-field>
        <juice-field label="Notes"><textarea juiceInput rows="4"></textarea></juice-field>
      </div>
      <footer class="dd-foot">
        <button juiceButton variant="primary" (click)="ref.close()">Save</button>
        <button juiceButton variant="ghost" (click)="ref.close()">Cancel</button>
      </footer>
    </ng-template>

    <ng-template #sheet let-ref>
      <h2 id="dd-sheet-title" class="dd-title dd-pad">Route to a team</h2>
      <ul class="dd-list">
        @for (t of teams; track t) {
          <li><button juiceButton variant="ghost" class="dd-item" (click)="ref.close(t)">{{ t }}</button></li>
        }
      </ul>
    </ng-template>
  `,
  styles: `
    .dd-actions { display: flex; flex-wrap: wrap; gap: 8px; font-family: var(--juice-font-sans); }
    .dd-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px 12px 24px;
      border-bottom: 1px solid var(--juice-color-border); position: sticky; top: 0; background: inherit; }
    .dd-title { margin: 0; font-size: 16px; font-weight: 600; }
    .dd-pad { padding: 12px 24px 8px; }
    .dd-body { display: flex; flex-direction: column; gap: var(--juice-field-stack-gap); padding: 20px 24px; flex: 1 1 auto; }
    .dd-foot { display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 24px; border-top: 1px solid var(--juice-color-border); }
    .dd-list { display: flex; flex-direction: column; margin: 0; padding: 4px 8px 12px; list-style: none; }
    .dd-list li { display: flex; flex-direction: column; }
    .dd-list .dd-item { justify-content: flex-start; }
  `,
})
class DialogDemo {
  private readonly dialog = inject(JuiceDialog);
  private readonly formTpl = viewChild.required<TemplateRef<unknown>>('form');
  private readonly sheetTpl = viewChild.required<TemplateRef<unknown>>('sheet');
  protected readonly teams = ['Payments', 'Platform', 'Identity', 'Data'];

  openForm(): DialogRef { return this.dialog.open(this.formTpl(), { size: 'md', ariaLabelledBy: 'dd-form-title' }); }
  openSheet(): DialogRef { return this.dialog.open(this.sheetTpl(), { size: 'sm', mobile: 'sheet', ariaLabelledBy: 'dd-sheet-title' }); }
}

const meta: Meta = {
  title: 'UI/Dialog',
  decorators: [moduleMetadata({ imports: [DialogDemo] })],
  render: () => ({ template: `<juice-dialog-demo />` }),
};
export default meta;

const open = (id: string) => async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  (canvasElement.querySelector(`[data-testid="${id}"]`) as HTMLButtonElement).click();
};

export const FormDesktop: StoryObj = { globals: { viewport: { value: 'desktop' } }, play: open('open-form') };
export const FormMobileFullscreen: StoryObj = { globals: { viewport: { value: 'mobile' } }, play: open('open-form') };
export const ChoiceMobileSheet: StoryObj = { globals: { viewport: { value: 'mobile' } }, play: open('open-sheet') };
export const ChoiceTablet: StoryObj = { globals: { viewport: { value: 'tablet' } }, play: open('open-sheet') };
