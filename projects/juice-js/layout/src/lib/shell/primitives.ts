import { ChangeDetectionStrategy, Component, ViewEncapsulation, computed, input } from '@angular/core';

/** A step of the spacing scale (`--juice-space-<step>`, n × 4px). */
export type JuiceSpace = '0' | '0-5' | '1' | '2' | '3' | '4' | '5' | '6' | '8' | '10' | '12' | '16';
const SPACES: readonly string[] = ['0', '0-5', '1', '2', '3', '4', '5', '6', '8', '10', '12', '16'];

/** The gap as a token reference; a value off the scale falls back to the default step. */
function gapOf(value: JuiceSpace | number | string | null | undefined, fallback: JuiceSpace): string {
  const step = String(value ?? '');
  return `var(--juice-space-${SPACES.includes(step) ? step : fallback})`;
}

/** Children in a column, `gap` apart (a step of the spacing scale, default 4 = 16px). */
@Component({
  selector: 'juice-stack',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { 'class': 'juice-stack', '[style.gap]': 'gapValue()' },
  template: `<ng-content />`,
  styles: `.juice-stack { display: flex; flex-direction: column; min-width: 0; }`,
})
export class JuiceStack {
  readonly gap = input<JuiceSpace | number | string>('4');
  protected readonly gapValue = computed(() => gapOf(this.gap(), '4'));
}

/** Children in a row that wraps, `gap` apart (default 2 = 8px), centred on the cross axis. */
@Component({
  selector: 'juice-cluster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { 'class': 'juice-cluster', '[style.gap]': 'gapValue()' },
  template: `<ng-content />`,
  styles: `.juice-cluster { display: flex; flex-wrap: wrap; align-items: center; min-width: 0; }`,
})
export class JuiceCluster {
  readonly gap = input<JuiceSpace | number | string>('2');
  protected readonly gapValue = computed(() => gapOf(this.gap(), '2'));
}

/** Columns at least `min` wide filling the row (auto-fit), one column when the container is narrower; `gap` default 3 = 12px. */
@Component({
  selector: 'juice-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { 'class': 'juice-grid', '[style.gap]': 'gapValue()', '[style.--juice-grid-min]': 'min()' },
  template: `<ng-content />`,
  styles: `.juice-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--juice-grid-min)), 1fr)); min-width: 0; }`,
})
export class JuiceGrid {
  readonly min = input('18rem');
  readonly gap = input<JuiceSpace | number | string>('3');
  protected readonly gapValue = computed(() => gapOf(this.gap(), '3'));
}
