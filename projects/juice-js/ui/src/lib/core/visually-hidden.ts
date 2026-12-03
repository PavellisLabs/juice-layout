import { ChangeDetectionStrategy, Component, Directive, ViewEncapsulation } from '@angular/core';
import { loadStyles } from './style-loader';

@Component({
  selector: 'juice-visually-hidden-styles',
  template: '',
  styles: `.juice-visually-hidden { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden;
    clip-path: inset(50%); white-space: nowrap; border: 0; }`,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JuiceVisuallyHiddenStyles {}

/** Text for screen readers only. */
@Directive({ selector: '[juiceVisuallyHidden]', host: { class: 'juice-visually-hidden' } })
export class JuiceVisuallyHidden {
  constructor() {
    loadStyles(JuiceVisuallyHiddenStyles);
  }
}
