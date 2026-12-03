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
    template: `<div style="display:grid;gap:12px">
      <label><input type="checkbox" juiceCheckbox /> Unchecked</label>
      <label><input type="checkbox" juiceCheckbox checked /> Checked</label>
      <label><input type="checkbox" juiceCheckbox indeterminate /> Indeterminate</label>
      <label><input type="checkbox" juiceCheckbox disabled /> Disabled</label>
      <label><input type="checkbox" juiceCheckbox disabled checked /> Disabled, checked</label></div>`,
  }),
};

/** Every state side by side in both themes. Hover, focus and pressed are forced with storybook-addon-pseudo-states. */
export const CheckboxStates: S = {
  parameters: {
    layout: 'fullscreen',
    pseudo: {
      hover: ['.st-hover', '.st-hover > input'],
      focusVisible: ['.st-focus > input'],
      active: ['.st-active', '.st-active > input'],
    },
  },
  render: () => ({
    styles: [`
      .cb-themes { display: grid; grid-template-columns: repeat(auto-fit, minmax(440px, 1fr)); }
      .cb-panel { background: var(--juice-color-bg); color: var(--juice-color-text); padding: 24px 28px 28px; font-family: var(--juice-font-sans); }
      .cb-title { margin: 0 0 16px; font-size: 12px; font-weight: 500; color: var(--juice-color-text-muted); }
      .cb-grid { display: grid; grid-template-columns: max-content repeat(5, max-content); gap: 14px 24px; align-items: center; }
      .cb-h, .cb-r { font-size: 12px; color: var(--juice-color-text-muted); }
      .cb-demo { display: grid; gap: 10px; margin-top: 28px; padding-top: 20px; border-top: 1px solid var(--juice-color-border); max-width: 360px; }
      .cb-children { display: grid; gap: 10px; padding-left: 24px; }
    `],
    template: `<div class="cb-themes">
      <section class="cb-panel" data-theme="light" aria-label="Light theme">
        <h3 class="cb-title">Light</h3>
        <div class="cb-grid"><span></span><span class="cb-h">Rest</span><span class="cb-h">Hover</span><span class="cb-h">Focus</span><span class="cb-h">Pressed</span><span class="cb-h">Disabled</span>
          <span class="cb-r">Unchecked</span><label><input type="checkbox" juiceCheckbox /> Label</label><label class="st-hover"><input type="checkbox" juiceCheckbox /> Label</label><label class="st-focus"><input type="checkbox" juiceCheckbox /> Label</label><label class="st-active"><input type="checkbox" juiceCheckbox /> Label</label><label><input type="checkbox" juiceCheckbox disabled /> Label</label>
          <span class="cb-r">Checked</span><label><input type="checkbox" juiceCheckbox checked /> Label</label><label class="st-hover"><input type="checkbox" juiceCheckbox checked /> Label</label><label class="st-focus"><input type="checkbox" juiceCheckbox checked /> Label</label><label class="st-active"><input type="checkbox" juiceCheckbox checked /> Label</label><label><input type="checkbox" juiceCheckbox checked disabled /> Label</label>
          <span class="cb-r">Indeterminate</span><label><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label class="st-hover"><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label class="st-focus"><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label class="st-active"><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label><input type="checkbox" juiceCheckbox indeterminate disabled /> Label</label></div>
        <div class="cb-demo">
          <label><input type="checkbox" juiceCheckbox indeterminate /> Select all services</label>
          <div class="cb-children">
            <label><input type="checkbox" juiceCheckbox checked /> checkout-api</label>
            <label><input type="checkbox" juiceCheckbox /> payments-worker</label>
          </div>
          <label class="cb-wrap"><input type="checkbox" juiceCheckbox /> Notify the on-call engineer when an alert stays unacknowledged for more than fifteen minutes</label>
        </div>
      </section>
      <section class="cb-panel" data-theme="dark" aria-label="Dark theme">
        <h3 class="cb-title">Dark</h3>
        <div class="cb-grid"><span></span><span class="cb-h">Rest</span><span class="cb-h">Hover</span><span class="cb-h">Focus</span><span class="cb-h">Pressed</span><span class="cb-h">Disabled</span>
          <span class="cb-r">Unchecked</span><label><input type="checkbox" juiceCheckbox /> Label</label><label class="st-hover"><input type="checkbox" juiceCheckbox /> Label</label><label class="st-focus"><input type="checkbox" juiceCheckbox /> Label</label><label class="st-active"><input type="checkbox" juiceCheckbox /> Label</label><label><input type="checkbox" juiceCheckbox disabled /> Label</label>
          <span class="cb-r">Checked</span><label><input type="checkbox" juiceCheckbox checked /> Label</label><label class="st-hover"><input type="checkbox" juiceCheckbox checked /> Label</label><label class="st-focus"><input type="checkbox" juiceCheckbox checked /> Label</label><label class="st-active"><input type="checkbox" juiceCheckbox checked /> Label</label><label><input type="checkbox" juiceCheckbox checked disabled /> Label</label>
          <span class="cb-r">Indeterminate</span><label><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label class="st-hover"><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label class="st-focus"><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label class="st-active"><input type="checkbox" juiceCheckbox indeterminate /> Label</label><label><input type="checkbox" juiceCheckbox indeterminate disabled /> Label</label></div>
        <div class="cb-demo">
          <label><input type="checkbox" juiceCheckbox indeterminate /> Select all services</label>
          <div class="cb-children">
            <label><input type="checkbox" juiceCheckbox checked /> checkout-api</label>
            <label><input type="checkbox" juiceCheckbox /> payments-worker</label>
          </div>
          <label class="cb-wrap"><input type="checkbox" juiceCheckbox /> Notify the on-call engineer when an alert stays unacknowledged for more than fifteen minutes</label>
        </div>
      </section>
    </div>`,
  }),
};
