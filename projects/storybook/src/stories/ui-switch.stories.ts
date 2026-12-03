import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceSwitch } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The switch: an on/off setting that applies at once (a choice you submit with a form is a checkbox). A native checkbox with
 * role="switch"; Space toggles it. Off, the thumb sits at the start in the edge colour; on, at the end on the accent fill.
 */
const STATES = `
  <div class="sw-grid">
    <label><input type="checkbox" juiceSwitch checked /> Page on-call</label>
    <label><input type="checkbox" juiceSwitch /> Weekly digest</label>
    <label class="st-hover"><input type="checkbox" juiceSwitch /> Hover</label>
    <label class="st-focus"><input type="checkbox" juiceSwitch checked /> Focus</label>
    <label><input type="checkbox" juiceSwitch checked disabled /> Disabled, on</label>
    <label><input type="checkbox" juiceSwitch disabled /> Disabled, off</label>
    <label class="sw-long"><input type="checkbox" juiceSwitch checked />
      Gửi thông báo khẩn cấp cho người trực khi mức độ nghiêm trọng từ Cao trở lên</label>
  </div>
  <style>
    .sw-grid { display: grid; gap: 12px; justify-items: start; max-width: 360px; }
  </style>`;

const meta: Meta = {
  title: 'UI/Switch',
  decorators: [moduleMetadata({ imports: [JuiceSwitch] })],
};
export default meta;

export const States: StoryObj = {
  parameters: { pseudo: { hover: ['.st-hover input'], focusVisible: ['.st-focus input'] } },
  render: () => ({ template: themePanels(STATES) }),
};

export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(STATES) }),
};
