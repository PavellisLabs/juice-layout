import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceGrid } from '@juice-js/layout';
import { JuiceCard } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const DASHBOARD = `
  <juice-grid min="8rem">
    <a juiceCard href="#healthy"><strong>12</strong> khoẻ mạnh</a>
    <a juiceCard href="#degraded"><strong>3</strong> suy giảm</a>
    <a juiceCard href="#failing"><strong>1</strong> lỗi</a>
  </juice-grid>
  <juice-grid min="18.75rem" style="margin-top: 12px">
    <section juiceCard><h3>Bằng chứng</h3><p>Tỷ lệ lỗi 5xx tăng gấp ba trong mười phút.</p></section>
    <section juiceCard><h3>Sức khoẻ đối tượng</h3><p>Môi trường sản xuất: suy giảm.</p></section>
  </juice-grid>`;

const meta: Meta = { title: 'UI/Card', decorators: [moduleMetadata({ imports: [JuiceCard, JuiceGrid] })] };
export default meta;

export const Dashboard: StoryObj = { render: () => ({ template: themePanels(DASHBOARD) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(DASHBOARD) }),
};
