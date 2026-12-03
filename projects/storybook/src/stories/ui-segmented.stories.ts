import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceSegment, JuiceSegmented } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The segmented control: one value from two to five short options side by side (a view filter, a time range). One tab stop; the
 * arrows move and select. The selected segment takes the accent fill. On a narrow screen the segments wrap.
 */
const CONTROLS = `
  <div class="sg-col">
    <juice-segmented aria-label="Show" value="unread">
      <button juiceSegment value="all">All</button>
      <button juiceSegment value="unread">Unread</button>
      <button juiceSegment value="muted" disabled>Muted</button>
      <button juiceSegment value="archived">Archived</button>
    </juice-segmented>
    <juice-segmented aria-label="Range" value="24h">
      <button juiceSegment value="1h">1h</button>
      <button juiceSegment value="24h">24h</button>
      <button juiceSegment value="7d">7d</button>
      <button juiceSegment value="30d">30d</button>
    </juice-segmented>
    <juice-segmented aria-label="Hiển thị" value="unread">
      <button juiceSegment value="all">Tất cả</button>
      <button juiceSegment value="unread">Chưa đọc</button>
      <button juiceSegment value="archived">Đã lưu trữ</button>
    </juice-segmented>
    <juice-segmented aria-label="Locked" value="b" disabled>
      <button juiceSegment value="a">Option A</button>
      <button juiceSegment value="b">Option B</button>
    </juice-segmented>
  </div>
  <style>.sg-col { display: grid; gap: 16px; justify-items: start; }</style>`;

const meta: Meta = {
  title: 'UI/Segmented control',
  decorators: [moduleMetadata({ imports: [JuiceSegment, JuiceSegmented] })],
};
export default meta;

export const States: StoryObj = { render: () => ({ template: themePanels(CONTROLS) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(CONTROLS) }),
};
