import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceTab, JuiceTabs } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const TABS = `
  <juice-tabs label="Service, {theme}" selected="operations">
    <juice-tab value="overview" label="Tổng quan dịch vụ"><p>Overview</p></juice-tab>
    <juice-tab value="operations" label="Các thao tác"><p>Operations</p></juice-tab>
    <juice-tab value="dependencies" label="Phụ thuộc"><p>Dependencies</p></juice-tab>
    <juice-tab value="traces" label="Dấu vết phân tán"><p>Traces</p></juice-tab>
    <juice-tab value="logs" label="Nhật ký"><p>Logs</p></juice-tab>
    <juice-tab value="metrics" label="Số liệu đo lường"><p>Metrics</p></juice-tab>
  </juice-tabs>`;

const meta: Meta = { title: 'UI/Tabs', decorators: [moduleMetadata({ imports: [JuiceTabs, JuiceTab] })] };
export default meta;

export const Service: StoryObj = { render: () => ({ template: themePanels(TABS) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(TABS) }),
};
