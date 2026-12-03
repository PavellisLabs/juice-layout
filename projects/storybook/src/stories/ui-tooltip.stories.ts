import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuiceIconButton, JuiceTooltip } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The tooltip: a short label beside a control, after a short hover, at once on keyboard focus, on a touch long-press. Escape dismisses
 * it, the pointer can move onto it, and screen readers hear it as the control's description. Essential information never lives only here.
 */
const ROW = `
  <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:48px 8px">
    <button juiceIconButton aria-label="Mute" juiceTooltip="Mute alerts for an hour">🔕</button>
    <button juiceButton juiceTooltip="Pages the on-call engineer for this service" juiceTooltipPosition="below">Escalate</button>
    <button juiceIconButton aria-label="Copy" juiceTooltip="Sao chép mã dịch vụ vào bộ nhớ tạm" juiceTooltipPosition="end">⧉</button>
  </div>`;

const meta: Meta = {
  title: 'UI/Tooltip',
  decorators: [moduleMetadata({ imports: [JuiceButton, JuiceIconButton, JuiceTooltip] })],
};
export default meta;

export const Triggers: StoryObj = { render: () => ({ template: themePanels(ROW) }) };

/** Shown, so the bubble can be checked in both themes. */
export const Shown: StoryObj = {
  render: () => ({ template: themePanels(ROW) }),
  play: async ({ canvasElement }) => {
    for (const b of Array.from(canvasElement.querySelectorAll<HTMLElement>('[aria-label="Mute"]'))) b.dispatchEvent(new MouseEvent('mouseenter'));
  },
};
