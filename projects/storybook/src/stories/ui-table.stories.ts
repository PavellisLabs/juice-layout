import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceTable, JuiceTableScroll } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const ROWS = ['checkout', 'payments', 'inventory', 'shipping', 'notifications', 'search']
  .map((s, i) => `<tr><td>${s}</td><td juiceNum>${(i + 2) * 37}</td><td juiceNum>0.${i + 1}%</td><td juiceNum>${(i + 3) * 41} ms</td><td juiceNum>${(i + 1) * 3}</td></tr>`)
  .join('');

/** A metric breakdown: people compare across rows and columns, so it scrolls sideways, never turns into cards. */
const TABLE = `
  <juice-table-scroll label="Số liệu theo dịch vụ, {theme}" stickyFirst style="max-block-size: 220px">
    <table juiceTable>
      <thead><tr><th>Dịch vụ</th><th juiceNum>Yêu cầu mỗi giây</th><th juiceNum>Tỷ lệ lỗi</th><th juiceNum>Độ trễ p95</th><th juiceNum>Phiên bản</th></tr></thead>
      <tbody>${ROWS}</tbody>
    </table>
  </juice-table-scroll>`;

const meta: Meta = { title: 'UI/Table', decorators: [moduleMetadata({ imports: [JuiceTable, JuiceTableScroll] })] };
export default meta;

export const MetricBreakdown: StoryObj = { render: () => ({ template: themePanels(TABLE) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(TABLE) }),
};
/** Without a sticky first column: both edge shadows, the header's included (#137). */
export const WithoutStickyColumn: StoryObj = { render: () => ({ template: themePanels(TABLE.replace(' stickyFirst', '')) }) };
