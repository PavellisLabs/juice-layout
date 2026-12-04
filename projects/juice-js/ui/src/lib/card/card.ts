import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation } from '@angular/core';
import { loadStyles } from '../core/style-loader';

@Component({
  selector: 'juice-card-styles',
  template: '',
  styles: `
    .juice-card {
      display: block; box-sizing: border-box; padding: var(--juice-card-padding-y) var(--juice-card-padding-x);
      border: 1px solid var(--juice-card-border); border-radius: var(--juice-card-radius); background: var(--juice-card-bg);
      color: var(--juice-color-text);
    }
    a.juice-card, button.juice-card { font: inherit; text-align: start; text-decoration: none; cursor: pointer; }
    a.juice-card:hover, button.juice-card:hover { background: var(--juice-card-hover-bg); }
    a.juice-card:focus-visible, button.juice-card:focus-visible { outline: 2px solid var(--juice-card-focus-ring); outline-offset: 2px; }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuiceCardStyles {}

/** A card surface on any element; on a link or button it is interactive (a dashboard tile). */
@Directive({ selector: '[juiceCard]', host: { class: 'juice-card' } })
export class JuiceCard {
  constructor() {
    loadStyles(JuiceCardStyles);
  }
}
