import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceDelta } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

const DELTAS = `
  <div style="display:grid;gap:10px">
    <juice-delta [from]="0.004" [to]="0.021" format="percent" label="Error rate" tone="warn" />
    <juice-delta [from]="41" [to]="35" format="ms" label="p95 latency" />
    <juice-delta [from]="1200" [to]="980" relative label="Throughput" tone="warn" />
    <juice-delta [from]="0.6" [to]="0.6" format="percent" label="CPU" />
    <juice-delta [from]="0.004" [to]="null" label="Error rate">Not enough data (120 of 500 requests)</juice-delta>
  </div>`;

const meta: Meta = { title: 'UI/Delta', decorators: [moduleMetadata({ imports: [JuiceDelta] })] };
export default meta;

/** A rise in points, a fall in ms, a relative drop, no change, and too little data: in both modes, neutral and warn tones. */
export const Deltas: StoryObj = {
  render: () => ({ template: themePanels(DELTAS) }),
  play: async ({ canvasElement }) => {
    const shown = Array.from(canvasElement.querySelectorAll('juice-delta')).slice(0, 5).map((d) => d.textContent!.replace(/\s+/g, ' ').trim());
    const expected = ['▲ +1.7 pp (0.4% → 2.1%)', '▼ −6 ms (41 ms → 35 ms)', '▼ −18.3% (1,200 → 980)', '= no change (60% → 60%)', 'Not enough data (120 of 500 requests)'];
    expected.forEach((e, i) => {
      if (!shown[i].startsWith(e)) throw new Error(`delta ${i + 1}: "${shown[i]}", expected "${e}"`);
    });
  },
};

export const Phone: StoryObj = {
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
  render: () => ({ template: themePanels(DELTAS) }),
};
