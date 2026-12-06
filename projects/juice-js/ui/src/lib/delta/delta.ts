import { ChangeDetectionStrategy, Component, ViewEncapsulation, booleanAttribute, computed, input } from '@angular/core';
import { JuiceVisuallyHidden } from '../core/visually-hidden';

/** How the two values are written: a fraction as a percentage (0.004 → 0.4%), milliseconds, a plain number, or your own. */
export type JuiceDeltaFormat = 'percent' | 'ms' | 'number' | ((value: number) => string);
/** Neutral unless the host decides a direction matters; the glyph and words carry the direction either way. */
export type JuiceDeltaTone = 'neutral' | 'ok' | 'warn' | 'bad';

/**
 * A change between two values: a glyph, the signed amount and both values (▲ +1.7 pp (0.4% → 2.1%)), with a sentence for screen
 * readers ("Error rate up 1.7 points, from 0.4% to 2.1%"). A percent changes in points, or with `relative` as a share of `from`.
 * When either value is null it shows its content instead, or "Not enough data": never a number.
 */
@Component({
  selector: 'juice-delta',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [JuiceVisuallyHidden],
  host: { class: 'juice-delta', '[attr.data-tone]': 'tone()' },
  template: `
    @if (change(); as c) {
      <span class="juice-delta__shown" aria-hidden="true"><span>{{ c.glyph }} {{ c.amount }}</span>&ngsp;<span>({{ c.from }} → {{ c.to }})</span></span>
      <span juiceVisuallyHidden>{{ c.spoken }}</span>
    } @else {
      <ng-content>Not enough data</ng-content>
    }
  `,
  styles: `
    .juice-delta { --_fg: var(--juice-delta-fg); color: var(--_fg); font-variant-numeric: tabular-nums; }
    /* The amount and the two values each stay whole; on a narrow screen the values wrap under the amount. */
    .juice-delta__shown { display: inline-flex; flex-wrap: wrap; column-gap: var(--juice-delta-gap); }
    .juice-delta__shown > span { white-space: nowrap; }
    .juice-delta[data-tone='ok'] { --_fg: var(--juice-delta-ok-fg); }
    .juice-delta[data-tone='warn'] { --_fg: var(--juice-delta-warn-fg); }
    .juice-delta[data-tone='bad'] { --_fg: var(--juice-delta-bad-fg); }
  `,
})
export class JuiceDelta {
  readonly from = input<number | null>(null);
  readonly to = input<number | null>(null);
  readonly format = input<JuiceDeltaFormat>('number');
  readonly relative = input(false, { transform: booleanAttribute });
  readonly tone = input<JuiceDeltaTone>('neutral');
  /** What changed, for the spoken sentence ("Error rate"). */
  readonly label = input('');

  protected readonly change = computed(() => {
    const [from, to, format] = [this.from(), this.to(), this.format()];
    if (from === null || to === null || !Number.isFinite(from) || !Number.isFinite(to)) return null;
    const value = typeof format === 'function' ? format : FORMATS[format];
    const diff = to - from;
    // The size of the change, unsigned, and how it is written and said.
    const [size, unit, spokenUnit] = this.relative() && from !== 0 ? [PERCENT.format(Math.abs(diff / from)), '', '']
      : format === 'percent' ? [POINTS.format(Math.abs(diff * 100)), ' pp', ' points'] : [value(Math.abs(diff)), '', ''];
    const [glyph, sign, word] = diff > 0 ? ['▲', '+', 'up'] : diff < 0 ? ['▼', '−', 'down'] : ['=', '', 'unchanged'];
    return {
      glyph,
      amount: diff === 0 ? 'no change' : `${sign}${size}${unit}`,
      from: value(from),
      to: value(to),
      spoken: [this.label(), diff === 0 ? word : `${word} ${size}${spokenUnit},`, `from ${value(from)} to ${value(to)}`].filter(Boolean).join(' '),
    };
  });
}

const PERCENT = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 });
const POINTS = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const FORMATS: Record<'percent' | 'ms' | 'number', (v: number) => string> = {
  percent: PERCENT.format,
  ms: new Intl.NumberFormat(undefined, { style: 'unit', unit: 'millisecond', unitDisplay: 'short', maximumFractionDigits: 0 }).format,
  number: new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format,
};
