import { Component, Directive, ViewEncapsulation, booleanAttribute, effect, ElementRef, inject, input } from '@angular/core';
import { loadStyles } from '../core/style-loader';

const CHECKBOX_STYLES = `
  input[type='checkbox'][juiceCheckbox] {
    appearance: none;
    box-sizing: border-box;
    position: relative;
    flex: none;
    width: 1rem;
    height: 1rem;
    margin: 0;
    border: 1px solid var(--juice-color-border-strong);
    border-radius: var(--juice-radius-sm);
    background: var(--juice-color-surface);
    vertical-align: middle;
    cursor: pointer;
  }
  input[type='checkbox'][juiceCheckbox]:checked,
  input[type='checkbox'][juiceCheckbox]:indeterminate {
    border-color: var(--juice-color-accent);
    background: var(--juice-color-accent);
  }
  input[type='checkbox'][juiceCheckbox]:checked::after {
    content: '';
    position: absolute;
    left: 4px;
    top: 1px;
    width: 4px;
    height: 8px;
    border: solid var(--juice-color-text-on-accent);
    border-width: 0 2px 2px 0;
    transform: rotate(45deg);
  }
  input[type='checkbox'][juiceCheckbox]:indeterminate::after {
    content: '';
    position: absolute;
    left: 3px;
    top: 6px;
    width: 8px;
    height: 2px;
    background: var(--juice-color-text-on-accent);
  }
  input[type='checkbox'][juiceCheckbox]:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: 2px; }
  input[type='checkbox'][juiceCheckbox]:disabled {
    border-color: transparent;
    background: var(--juice-color-disabled-bg);
    cursor: not-allowed;
  }
`;

@Component({ selector: 'juice-checkbox-styles', template: '', styles: CHECKBOX_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceCheckboxStyles {}

/** Styled native checkbox. `indeterminate` sets the DOM property (it has no attribute). Label it with a `<label>` or `aria-label`. */
@Directive({ selector: 'input[type=checkbox][juiceCheckbox]' })
export class JuiceCheckbox {
  readonly indeterminate = input(false, { transform: booleanAttribute });

  constructor() {
    loadStyles(JuiceCheckboxStyles);
    const el = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    effect(() => {
      el.indeterminate = this.indeterminate();
    });
  }
}
