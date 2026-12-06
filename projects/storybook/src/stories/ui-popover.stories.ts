import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceButton, JuicePopover } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const POPOVER = `
  <button juiceButton [juicePopover]="changes">3 changes</button>
  <ng-template #changes>
    <ul class="pv-list" style="margin:0;padding-inline-start:1.1em;display:grid;gap:2px">
      <li>14:02 · <a href="#r">Release 1.4.2 → 1.5.0</a></li>
      <li>14:03 · <a href="#c">Config: connection pool 50 → 80</a></li>
      <li>14:03 · <a href="#f">Flag: new-checkout on for 10%</a></li>
    </ul>
  </ng-template>`;

// The content is the host's: its links get the pointer's target size (24px mouse, 44px touch) like any control.
const STYLES = ['.pv-list a { display: inline-flex; align-items: center; min-block-size: var(--juice-target-size); }'];

const meta: Meta = { title: 'UI/Popover', decorators: [moduleMetadata({ imports: [JuiceButton, JuicePopover] })] };
export default meta;

const settle = () => new Promise((r) => setTimeout(r, 50));

/** Merged change markers: the control opens the list, focus moves to its first link, Escape brings focus back. */
export const Changes: StoryObj = {
  render: () => ({ template: themePanels(POPOVER), styles: STYLES }),
  play: async ({ canvasElement }) => {
    const open = canvasElement.querySelector<HTMLButtonElement>('[aria-haspopup=dialog]')!;
    open.click();
    await settle();
    if (open.getAttribute('aria-expanded') !== 'true') throw new Error('aria-expanded is not true when open');
    if (document.activeElement?.textContent !== 'Release 1.4.2 → 1.5.0') throw new Error('focus did not move to the first link');
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    if (document.activeElement !== open) throw new Error('Escape did not return focus to the control');
    open.click(); // left open for the a11y and responsive checks
  },
};

export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(POPOVER), styles: STYLES }),
  play: async ({ canvasElement }) => {
    canvasElement.querySelector<HTMLButtonElement>('[aria-haspopup=dialog]')!.click();
  },
};
