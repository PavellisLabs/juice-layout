import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceCount, JuiceIconButton } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The count on a control: unread items on a bell or a tab. Accent by default (news, not a fault), neutral for a quiet tally, bad only
 * for counts that really are alerts. Drawn only: the control says the number in its name.
 */
const BELL = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>`;
const ROW = `
  <div style="display:flex;flex-wrap:wrap;gap:24px;align-items:center;padding:12px 4px">
    <button juiceIconButton style="position:relative" aria-label="Notifications 3 unread, {theme}">${BELL}<juice-count class="juice-count--corner" [value]="3" /></button>
    <button juiceIconButton style="position:relative" aria-label="Notifications 99+ unread, {theme}">${BELL}<juice-count class="juice-count--corner" [value]="150" /></button>
    <button juiceIconButton style="position:relative" aria-label="Alerts 2 firing, {theme}">${BELL}<juice-count class="juice-count--corner" tone="bad" [value]="2" /></button>
    <span>Thông báo chưa đọc <juice-count tone="neutral" [value]="12" /></span>
  </div>`;

const meta: Meta = {
  title: 'UI/Count',
  decorators: [moduleMetadata({ imports: [JuiceCount, JuiceIconButton] })],
};
export default meta;

export const Tones: StoryObj = { render: () => ({ template: themePanels(ROW) }) };
