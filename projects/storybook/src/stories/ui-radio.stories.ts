import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceRadio, JuiceRadioGroup } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The radio group: one value from a short list. Native radios, so the arrow keys move and select, and the group is one tab stop.
 * Checked: the accent fill with a dot; disabled checked keeps a neutral fill and its dot.
 */
const GROUPS = `
  <div class="rd-col">
    <juice-radio-group label="Severity" value="high">
      <label><input type="radio" juiceRadio value="low" /> Low</label>
      <label><input type="radio" juiceRadio value="medium" disabled /> Medium (not available)</label>
      <label><input type="radio" juiceRadio value="high" /> High</label>
      <label><input type="radio" juiceRadio value="critical" /> Gọi điện cho người trực và trưởng nhóm khi mức độ là Nghiêm trọng</label>
    </juice-radio-group>
    <juice-radio-group label="Channel" value="sms" orientation="horizontal">
      <label><input type="radio" juiceRadio value="email" /> Email</label>
      <label><input type="radio" juiceRadio value="sms" /> SMS</label>
      <label><input type="radio" juiceRadio value="push" /> Push</label>
    </juice-radio-group>
    <juice-radio-group label="Locked" value="b" disabled>
      <label><input type="radio" juiceRadio value="a" /> Option A</label>
      <label><input type="radio" juiceRadio value="b" /> Option B</label>
    </juice-radio-group>
  </div>
  <style>.rd-col { display: grid; gap: 24px; max-width: 360px; }</style>`;

const meta: Meta = {
  title: 'UI/Radio group',
  decorators: [moduleMetadata({ imports: [JuiceRadio, JuiceRadioGroup] })],
};
export default meta;

export const States: StoryObj = { render: () => ({ template: themePanels(GROUPS) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(GROUPS) }),
};
