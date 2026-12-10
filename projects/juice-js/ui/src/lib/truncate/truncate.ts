import { Directive, ElementRef, inject, input } from '@angular/core';
import { JuiceTooltip } from '../tooltip/tooltip';

/**
 * One line of text cut with an ellipsis when it doesn't fit; on hover or keyboard focus the full text shows in a tooltip, and only
 * if it was cut (checked then, so a long list adds no observer per row). Screen readers read the element's own full text.
 * The element needs a block or inline-block box (a grid or flex item has one). The tooltip opens on hover or focus, so a keyboard or
 * touch user reaches the full text only if the element is focusable (a link, a button): on anything else (a heading, a cell) show the
 * full text elsewhere too, or let it wrap instead.
 *
 * ```html
 * <span class="name" juiceTruncate>{{ span.name }}</span>
 * ```
 */
@Directive({
  selector: '[juiceTruncate]',
  hostDirectives: [{ directive: JuiceTooltip, inputs: ['juiceTooltipPosition'] }],
  host: { style: 'overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-inline-size: 0' },
})
export class JuiceTruncate {
  /** The tooltip's text. Default: the element's text. */
  readonly juiceTruncate = input<string>('');

  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    inject(JuiceTooltip).overflowText = () => (el.scrollWidth > el.clientWidth ? this.juiceTruncate() || el.textContent || '' : '');
  }
}
