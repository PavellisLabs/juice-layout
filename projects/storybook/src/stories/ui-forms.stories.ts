import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { FormsModule } from '@angular/forms';
import { JuiceButton, JuiceCheckbox, JuiceField, JuiceFieldError, JuiceIconButton, JuiceInput, JuiceOption, JuiceRadio, JuiceSelect } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const meta: Meta = {
  title: 'UI/Forms',
  decorators: [moduleMetadata({ imports: [FormsModule, JuiceField, JuiceFieldError, JuiceInput, JuiceSelect, JuiceOption, JuiceCheckbox, JuiceRadio, JuiceButton, JuiceIconButton] })],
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

/** A checkbox or radio in its label sits centred on the label's first line, also when the label wraps. */
export const SelectionFirstLine: S = {
  render: () => ({
    // The browser's own input font, as in an app without a CSS reset (the preview's Tailwind preflight gives inputs the page's).
    styles: [':where(.sfl) input { font: revert; }'],
    template: `<div class="sfl" style="display:grid;gap:12px;max-width:260px">
      <label><input type="checkbox" juiceCheckbox /> Every week</label>
      <label><input type="checkbox" juiceCheckbox /> Notify the on-call engineer when an alert stays unacknowledged</label>
      <label><input type="radio" juiceRadio name="sfl" /> Only this rule</label>
      <label><input type="radio" juiceRadio name="sfl" /> Every alert on this service, whatever rule raised it</label></div>`,
  }),
  play: async ({ canvasElement }) => {
    for (const label of Array.from(canvasElement.querySelectorAll('label'))) {
      const box = label.querySelector('input')!.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(label.lastChild!);
      const line = range.getClientRects()[0];
      const off = line.top + line.height / 2 - (box.top + box.height / 2);
      if (Math.abs(off) > 1) throw new Error(`"${label.textContent!.trim()}": the control is ${off.toFixed(1)}px off its first line`);
    }
  },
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
      .cb-themes { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr)); }
      .cb-panel { background: var(--juice-color-bg); color: var(--juice-color-text); padding: 24px 28px 28px; font-family: var(--juice-font-sans); }
      .cb-title { margin: 0 0 16px; font-size: 12px; font-weight: 500; color: var(--juice-color-text-muted); }
      /* A reference table of every state: wider than a phone, so it scrolls inside itself, never the page. */
      .cb-grid { display: grid; grid-template-columns: max-content repeat(5, max-content); gap: 14px 24px; align-items: center; overflow-x: auto; padding-bottom: 4px; }
      .cb-h, .cb-r { font-size: 12px; color: var(--juice-color-text-muted); }
      .cb-demo { display: grid; gap: 10px; margin-top: 28px; padding-top: 20px; border-top: 1px solid var(--juice-color-border); max-width: 360px; }
      .cb-children { display: grid; gap: 10px; padding-left: 24px; }
    `],
    template: `<div class="cb-themes">
      <section class="cb-panel" data-theme="light" aria-label="Light theme">
        <h3 class="cb-title">Light</h3>
        <div class="cb-grid" data-juice-scroll="x"><span></span><span class="cb-h">Rest</span><span class="cb-h">Hover</span><span class="cb-h">Focus</span><span class="cb-h">Pressed</span><span class="cb-h">Disabled</span>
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
        <div class="cb-grid" data-juice-scroll="x"><span></span><span class="cb-h">Rest</span><span class="cb-h">Hover</span><span class="cb-h">Focus</span><span class="cb-h">Pressed</span><span class="cb-h">Disabled</span>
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

/**
 * The whole form system, every control in every state, light and dark. Hover and focus are forced with
 * storybook-addon-pseudo-states; the open select is opened from the keyboard by the play function.
 */
export const FormStates: S = {
  parameters: {
    layout: 'fullscreen',
    pseudo: {
      hover: ['.st-hover input', '.st-hover .juice-select__trigger'],
      focus: ['.st-focus input', '.st-focus textarea'],
      focusVisible: ['.st-focus .juice-select__trigger'],
    },
  },
  play: async ({ canvasElement }) => {
    for (const t of Array.from(canvasElement.querySelectorAll<HTMLButtonElement>('.st-open .juice-select__trigger'))) {
      t.focus();
      t.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    }
  },
  render: () => ({
    styles: [`
      .fs-panel { background: var(--juice-color-bg); color: var(--juice-color-text); padding: 24px 28px 32px; font-family: var(--juice-font-sans); }
      .fs-panel + .fs-panel { border-top: 1px solid var(--juice-color-border); }
      .fs-title { margin: 0 0 4px; font-size: 12px; font-weight: 500; color: var(--juice-color-text-muted); }
      .fs-rt { margin: 22px 0 10px; font-size: 12px; font-weight: 500; color: var(--juice-color-text-subtle); }
      .fs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px 24px; align-items: start; }
      .fs-cap { margin-bottom: 6px; font-size: 11px; color: var(--juice-color-text-subtle); }
      .fs-cbs { display: flex; flex-wrap: wrap; gap: 14px 24px; }
      .fs-open { min-height: 200px; }
    `],
    template: `<div>
      <section class="fs-panel" data-theme="light" aria-label="Light theme">
        <h3 class="fs-title">Light</h3>
        <div class="fs-rt">Text input</div><div class="fs-grid">
          <div><div class="fs-cap">Rest</div><div class="fs-st "><juice-field label="Service name" hint="Lowercase, as in your deploy config"><input juiceInput placeholder="checkout-api" /></juice-field></div></div>
          <div><div class="fs-cap">Hover</div><div class="fs-st st-hover"><juice-field label="Service name"><input juiceInput placeholder="checkout-api" /></juice-field></div></div>
          <div><div class="fs-cap">Focus</div><div class="fs-st st-focus"><juice-field label="Service name"><input juiceInput value="payments" /></juice-field></div></div>
          <div><div class="fs-cap">Filled</div><div class="fs-st "><juice-field label="Service name"><input juiceInput value="payments-worker" /></juice-field></div></div>
          <div><div class="fs-cap">Read-only</div><div class="fs-st "><juice-field label="Environment"><input juiceInput readonly value="production" /></juice-field></div></div>
          <div><div class="fs-cap">Disabled</div><div class="fs-st "><juice-field label="Region"><input juiceInput disabled value="eu-west-1" /></juice-field></div></div>
        </div>
        <div class="fs-rt">Validation</div><div class="fs-grid">
          <div><div class="fs-cap">Error</div><div class="fs-st "><juice-field label="Alert email" error="Enter a full email address"><input juiceInput value="oncall@" /></juice-field></div></div>
          <div><div class="fs-cap">Error, focused</div><div class="fs-st st-focus"><juice-field label="Alert email" error="Enter a full email address"><input juiceInput value="oncall@" /></juice-field></div></div>
          <div><div class="fs-cap">Warning</div><div class="fs-st "><juice-field label="Threshold" warning="Above 95% rarely fires before users notice"><input juiceInput value="98%" /></juice-field></div></div>
          <div><div class="fs-cap">Success</div><div class="fs-st "><juice-field label="Webhook URL" success="Test delivery succeeded"><input juiceInput value="https://hooks.acme.dev/obs" /></juice-field></div></div>
        </div>
        <div class="fs-rt">Textarea</div><div class="fs-grid">
          <div><div class="fs-cap">Rest, with counter</div><div class="fs-st "><juice-field label="Runbook note" counter><textarea juiceInput maxlength="280" placeholder="What should on-call check first?"></textarea></juice-field></div></div>
          <div><div class="fs-cap">Focus</div><div class="fs-st st-focus"><juice-field label="Runbook note" counter><textarea juiceInput maxlength="280">Check the queue depth on payments-worker before restarting.</textarea></juice-field></div></div>
          <div><div class="fs-cap">Near the limit</div><div class="fs-st "><juice-field label="Short note" counter><textarea juiceInput maxlength="40">Restart only after draining the queue.</textarea></juice-field></div></div>
          <div><div class="fs-cap">Disabled</div><div class="fs-st "><juice-field label="Runbook note"><textarea juiceInput disabled>Locked by the incident commander.</textarea></juice-field></div></div>
        </div>
        <div class="fs-rt">Select</div><div class="fs-grid">
          <div><div class="fs-cap">Placeholder</div><div class="fs-st "><juice-field label="Region"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Hover</div><div class="fs-st st-hover"><juice-field label="Region"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Focus</div><div class="fs-st st-focus"><juice-field label="Region"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Error</div><div class="fs-st "><juice-field label="Region" error="Pick where the data lives"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Disabled</div><div class="fs-st "><juice-field label="Region"><juice-select placeholder="Choose a region" disabled><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
        </div>
        <div class="fs-rt">Select, open (keyboard on the selected option)</div><div class="fs-grid fs-open">
          <div class="fs-st st-open"><juice-field label="Region"><juice-select placeholder="Choose a region" value="us"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div>
        </div>
        <div class="fs-rt">Checkbox</div><div class="fs-cbs">
          <label><input type="checkbox" juiceCheckbox /> Unchecked</label>
          <label><input type="checkbox" juiceCheckbox checked /> Checked</label>
          <label><input type="checkbox" juiceCheckbox indeterminate /> Indeterminate</label>
          <label><input type="checkbox" juiceCheckbox disabled /> Disabled</label>
          <label><input type="checkbox" juiceCheckbox disabled checked /> Disabled, checked</label>
        </div>
      </section>
      <section class="fs-panel" data-theme="dark" aria-label="Dark theme">
        <h3 class="fs-title">Dark</h3>
        <div class="fs-rt">Text input</div><div class="fs-grid">
          <div><div class="fs-cap">Rest</div><div class="fs-st "><juice-field label="Service name" hint="Lowercase, as in your deploy config"><input juiceInput placeholder="checkout-api" /></juice-field></div></div>
          <div><div class="fs-cap">Hover</div><div class="fs-st st-hover"><juice-field label="Service name"><input juiceInput placeholder="checkout-api" /></juice-field></div></div>
          <div><div class="fs-cap">Focus</div><div class="fs-st st-focus"><juice-field label="Service name"><input juiceInput value="payments" /></juice-field></div></div>
          <div><div class="fs-cap">Filled</div><div class="fs-st "><juice-field label="Service name"><input juiceInput value="payments-worker" /></juice-field></div></div>
          <div><div class="fs-cap">Read-only</div><div class="fs-st "><juice-field label="Environment"><input juiceInput readonly value="production" /></juice-field></div></div>
          <div><div class="fs-cap">Disabled</div><div class="fs-st "><juice-field label="Region"><input juiceInput disabled value="eu-west-1" /></juice-field></div></div>
        </div>
        <div class="fs-rt">Validation</div><div class="fs-grid">
          <div><div class="fs-cap">Error</div><div class="fs-st "><juice-field label="Alert email" error="Enter a full email address"><input juiceInput value="oncall@" /></juice-field></div></div>
          <div><div class="fs-cap">Error, focused</div><div class="fs-st st-focus"><juice-field label="Alert email" error="Enter a full email address"><input juiceInput value="oncall@" /></juice-field></div></div>
          <div><div class="fs-cap">Warning</div><div class="fs-st "><juice-field label="Threshold" warning="Above 95% rarely fires before users notice"><input juiceInput value="98%" /></juice-field></div></div>
          <div><div class="fs-cap">Success</div><div class="fs-st "><juice-field label="Webhook URL" success="Test delivery succeeded"><input juiceInput value="https://hooks.acme.dev/obs" /></juice-field></div></div>
        </div>
        <div class="fs-rt">Textarea</div><div class="fs-grid">
          <div><div class="fs-cap">Rest, with counter</div><div class="fs-st "><juice-field label="Runbook note" counter><textarea juiceInput maxlength="280" placeholder="What should on-call check first?"></textarea></juice-field></div></div>
          <div><div class="fs-cap">Focus</div><div class="fs-st st-focus"><juice-field label="Runbook note" counter><textarea juiceInput maxlength="280">Check the queue depth on payments-worker before restarting.</textarea></juice-field></div></div>
          <div><div class="fs-cap">Near the limit</div><div class="fs-st "><juice-field label="Short note" counter><textarea juiceInput maxlength="40">Restart only after draining the queue.</textarea></juice-field></div></div>
          <div><div class="fs-cap">Disabled</div><div class="fs-st "><juice-field label="Runbook note"><textarea juiceInput disabled>Locked by the incident commander.</textarea></juice-field></div></div>
        </div>
        <div class="fs-rt">Select</div><div class="fs-grid">
          <div><div class="fs-cap">Placeholder</div><div class="fs-st "><juice-field label="Region"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Hover</div><div class="fs-st st-hover"><juice-field label="Region"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Focus</div><div class="fs-st st-focus"><juice-field label="Region"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Error</div><div class="fs-st "><juice-field label="Region" error="Pick where the data lives"><juice-select placeholder="Choose a region"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
          <div><div class="fs-cap">Disabled</div><div class="fs-st "><juice-field label="Region"><juice-select placeholder="Choose a region" disabled><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div></div>
        </div>
        <div class="fs-rt">Select, open (keyboard on the selected option)</div><div class="fs-grid fs-open">
          <div class="fs-st st-open"><juice-field label="Region"><juice-select placeholder="Choose a region" value="us"><juice-option value="eu">Europe</juice-option><juice-option value="us">United States</juice-option><juice-option value="sa">South America</juice-option><juice-option value="ap" disabled>Asia Pacific (soon)</juice-option></juice-select></juice-field></div>
        </div>
        <div class="fs-rt">Checkbox</div><div class="fs-cbs">
          <label><input type="checkbox" juiceCheckbox /> Unchecked</label>
          <label><input type="checkbox" juiceCheckbox checked /> Checked</label>
          <label><input type="checkbox" juiceCheckbox indeterminate /> Indeterminate</label>
          <label><input type="checkbox" juiceCheckbox disabled /> Disabled</label>
          <label><input type="checkbox" juiceCheckbox disabled checked /> Disabled, checked</label>
        </div>
      </section>
    </div>`,
  }),
};

/** Prefix and suffix: an icon, a unit, a clear button. With an affix the row carries the edge, focus halo and status colour. */
export const Affixes: S = {
  render: () => ({
    template: themePanels(`
      <div style="display:grid;gap:20px;max-width:320px">
        <juice-field label="Search services"><span juiceFieldPrefix aria-hidden="true">⌕</span><input juiceInput placeholder="checkout-api" /></juice-field>
        <juice-field label="Timeout" hint="Between 1 and 60"><input juiceInput value="30" /><span juiceFieldSuffix>seconds</span></juice-field>
        <juice-field label="Budget" error="Enter an amount above 0."><span juiceFieldPrefix>$</span><input juiceInput value="0" /><span juiceFieldSuffix>/ month</span></juice-field>
        <juice-field label="API key"><input juiceInput value="sk_live_…" readonly /><button juiceIconButton juiceFieldSuffix type="button" aria-label="Copy">⧉</button></juice-field>
      </div>`),
  }),
};

/** Several errors at once: an error list, or projected <juice-field-error> elements (each behind its own @if, as <mat-error> was). */
export const SeveralErrors: S = {
  render: () => ({
    props: { errors: ['Name is required.', 'Use at most 40 characters.'] },
    template: themePanels(`
      <div style="display:grid;gap:20px;max-width:320px">
        <juice-field label="Rule name" [error]="errors"><input juiceInput /></juice-field>
        <juice-field label="Email">
          <input juiceInput value="nope" />
          <juice-field-error>Enter an email address.</juice-field-error>
          <juice-field-error>Use the form name&#64;example.com.</juice-field-error>
        </juice-field>
      </div>`),
  }),
};

/** Several values (multiple): options show a box, a click, Space or Enter toggles one and the list stays open; the trigger lists two and "+N". */
export const MultiSelect: S = {
  render: () => ({
    props: { channels: ['email', 'sms', 'slack'] },
    template: `<div style="max-width:320px">
      <juice-field label="Notify by" hint="Pick every channel that should page on-call">
        <juice-select multiple placeholder="Choose channels" [(value)]="channels">
          <juice-option value="email">Email</juice-option><juice-option value="sms">SMS</juice-option>
          <juice-option value="push" disabled>Push (soon)</juice-option><juice-option value="slack">Slack</juice-option>
          <juice-option value="teams">Microsoft Teams</juice-option>
        </juice-select>
      </juice-field></div>`,
  }),
  play: async ({ canvasElement }) => {
    (canvasElement.querySelector('.juice-select__trigger') as HTMLElement).click();
  },
};
