import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuicePaginator } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The paginator. With a known length: rows per page, the range, first/previous/next/last. With cursor paging (no length): "Page n"
 * and previous/next. In a narrow container first, last and the rows-per-page label give way.
 */
const PAGERS = `
  <div style="display:grid;gap:20px">
    <juice-paginator label="Services pages, {theme}" [length]="134" [pageIndex]="2" [pageSize]="20" [pageSizeOptions]="[20, 50, 100]" />
    <juice-paginator label="Log pages, {theme}" [length]="null" [pageIndex]="1" [hasNext]="true" />
    <div style="max-width:320px"><juice-paginator label="Narrow pages, {theme}" [length]="134" [pageSize]="20" [pageSizeOptions]="[20, 50]" /></div>
  </div>`;

const meta: Meta = {
  title: 'UI/Paginator',
  decorators: [moduleMetadata({ imports: [JuicePaginator] })],
};
export default meta;

export const States: StoryObj = { render: () => ({ template: themePanels(PAGERS, { minWidth: 520 }) }) };
export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(PAGERS) }),
};
