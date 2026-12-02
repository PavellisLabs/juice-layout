import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { FormsModule } from '@angular/forms';
import { JuiceCheckbox, JuiceField, JuiceInput, JuiceOption, JuiceSelect } from '@juice-js/ui';

const meta: Meta = {
  title: 'UI/Forms',
  decorators: [moduleMetadata({ imports: [FormsModule, JuiceField, JuiceInput, JuiceSelect, JuiceOption, JuiceCheckbox] })],
};
export default meta;
type S = StoryObj;

export const Field: S = {
  render: () => ({
    template: `<div style="max-width:320px"><juice-field label="Name" hint="As on your invoice"><input juiceInput /></juice-field></div>`,
  }),
};

export const FieldWithError: S = {
  render: () => ({
    template: `<div style="max-width:320px"><juice-field label="Email" error="Enter a valid email"><input juiceInput value="nope" /></juice-field></div>`,
  }),
};

export const Textarea: S = {
  render: () => ({ template: `<div style="max-width:320px"><juice-field label="Notes"><textarea juiceInput rows="3"></textarea></juice-field></div>` }),
};

export const Select: S = {
  render: () => ({
    props: { value: null },
    template: `<div style="max-width:320px;min-height:200px"><juice-field label="Region">
      <juice-select placeholder="Choose a region" [(ngModel)]="value">
        <juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option>
        <juice-option value="ap" disabled>Asia Pacific (soon)</juice-option>
      </juice-select></juice-field></div>`,
  }),
};

export const Checkbox: S = {
  render: () => ({
    template: `<div style="display:grid;gap:8px;color:var(--juice-color-text)">
      <label><input type="checkbox" juiceCheckbox /> Unchecked</label>
      <label><input type="checkbox" juiceCheckbox checked /> Checked</label>
      <label><input type="checkbox" juiceCheckbox indeterminate /> Indeterminate</label>
      <label><input type="checkbox" juiceCheckbox disabled /> Disabled</label></div>`,
  }),
};
