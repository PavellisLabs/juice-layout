import { Component, Directive, ViewEncapsulation, booleanAttribute, effect, ElementRef, inject, input } from '@angular/core';
import { loadStyles } from '../core/style-loader';

const CHECKBOX_STYLES = `
  /* The marks are drawn on the box's own 16-unit grid (viewBox 0 0 16 16 = the border box), so they scale with
     --juice-checkbox-size and stay optically centred: the tick's bounding box is centred on (8, 8) and its 1.75 stroke
     matches the minus. */
  input[type='checkbox'][juiceCheckbox] {
    --_mark-check: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.75' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M4.75 8.25 6.9 10.4 11.25 5.6'/%3E%3C/svg%3E");
    --_mark-minus: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%23000' stroke-width='1.75' stroke-linecap='round'%3E%3Cpath d='M5 8h6'/%3E%3C/svg%3E");
    appearance: none;
    box-sizing: border-box;
    position: relative;
    flex: none;
    width: var(--juice-checkbox-size);
    height: var(--juice-checkbox-size);
    margin: 0;
    border: 1px solid var(--juice-checkbox-border);
    border-radius: var(--juice-checkbox-radius);
    background: var(--juice-checkbox-bg);
    vertical-align: middle;
    cursor: pointer;
    transition:
      background-color var(--juice-checkbox-duration) var(--juice-checkbox-ease),
      border-color var(--juice-checkbox-duration) var(--juice-checkbox-ease),
      transform var(--juice-checkbox-duration) var(--juice-checkbox-ease);
  }
  input[type='checkbox'][juiceCheckbox]::after {
    content: '';
    position: absolute;
    inset: -1px;
    background: var(--juice-checkbox-checked-fg);
    -webkit-mask: var(--_mark-check) center / 100% 100% no-repeat;
    mask: var(--_mark-check) center / 100% 100% no-repeat;
    opacity: 0;
    transform: scale(0.6);
    transition:
      opacity var(--juice-checkbox-duration) var(--juice-checkbox-ease),
      transform var(--juice-checkbox-duration) var(--juice-checkbox-ease);
  }
  input[type='checkbox'][juiceCheckbox]:indeterminate::after {
    -webkit-mask-image: var(--_mark-minus);
    mask-image: var(--_mark-minus);
  }
  input[type='checkbox'][juiceCheckbox]:is(:checked, :indeterminate)::after { opacity: 1; transform: none; }

  /* Filled: checked and indeterminate. */
  input[type='checkbox'][juiceCheckbox]:is(:checked, :indeterminate) {
    border-color: var(--juice-checkbox-checked-bg);
    background: var(--juice-checkbox-checked-bg);
  }

  /* Hover: the edge darkens on an empty box, the fill deepens on a filled one; the whole label is the target. */
  input[type='checkbox'][juiceCheckbox]:enabled:hover,
  label:hover > input[type='checkbox'][juiceCheckbox]:enabled {
    border-color: var(--juice-checkbox-hover-border);
  }
  input[type='checkbox'][juiceCheckbox]:enabled:is(:checked, :indeterminate):hover,
  label:hover > input[type='checkbox'][juiceCheckbox]:enabled:is(:checked, :indeterminate) {
    border-color: var(--juice-checkbox-checked-hover-bg);
    background: var(--juice-checkbox-checked-hover-bg);
  }

  /* Pressed: a small settle, not a bounce. */
  input[type='checkbox'][juiceCheckbox]:enabled:active,
  label:active > input[type='checkbox'][juiceCheckbox]:enabled {
    background: var(--juice-checkbox-active-bg);
    transform: scale(0.92);
  }
  input[type='checkbox'][juiceCheckbox]:enabled:is(:checked, :indeterminate):active,
  label:active > input[type='checkbox'][juiceCheckbox]:enabled:is(:checked, :indeterminate) {
    border-color: var(--juice-checkbox-checked-active-bg);
    background: var(--juice-checkbox-checked-active-bg);
  }

  input[type='checkbox'][juiceCheckbox]:focus-visible {
    outline: 2px solid var(--juice-checkbox-focus-ring);
    outline-offset: 2px;
  }

  /* Disabled: an empty box keeps its edge; a value keeps a neutral fill and its mark, so checked and unchecked stay apart. */
  input[type='checkbox'][juiceCheckbox]:disabled {
    border-color: var(--juice-checkbox-disabled-border);
    background: var(--juice-checkbox-disabled-bg);
    cursor: not-allowed;
  }
  input[type='checkbox'][juiceCheckbox]:disabled:is(:checked, :indeterminate) {
    border-color: var(--juice-checkbox-disabled-checked-bg);
    background: var(--juice-checkbox-disabled-checked-bg);
  }
  input[type='checkbox'][juiceCheckbox]:disabled::after { background: var(--juice-checkbox-disabled-checked-fg); }

  /* A <label> that wraps the box: 14px Inter, 8px gap, the box centred on the first line (1lh) so long labels wrap under
     the text, not under the box. :where() keeps it at zero specificity, so apps can restyle their labels. */
  :where(label:has(> input[type='checkbox'][juiceCheckbox])) {
    display: inline-flex;
    align-items: flex-start;
    /* The whole row is the target: at least --juice-target-size tall (24px mouse, 44px touch), one line centred in it. */
    box-sizing: border-box;
    min-height: var(--juice-target-size);
    padding-block: max(0px, (var(--juice-target-size) - 1lh) / 2);
    gap: var(--juice-checkbox-label-gap);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-checkbox-label-font-size);
    font-weight: var(--juice-checkbox-label-font-weight);
    line-height: var(--juice-checkbox-label-line-height);
    color: var(--juice-checkbox-label-fg);
    cursor: pointer;
  }
  /* A box without a wrapping label still gets a target of --juice-target-size around it. */
  input[type='checkbox'][juiceCheckbox]:not(label > *)::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: var(--juice-target-size);
    height: var(--juice-target-size);
    transform: translate(-50%, -50%);
  }
  /* 1lh is the element's own line height: the box takes the label's font, so it is the label's line. */
  :where(label:has(> input[type='checkbox'][juiceCheckbox])) > input[type='checkbox'][juiceCheckbox] {
    font: inherit;
    margin-block-start: calc((1lh - var(--juice-checkbox-size)) / 2);
  }
  :where(label:has(> input[type='checkbox'][juiceCheckbox]:disabled)) {
    color: var(--juice-checkbox-label-disabled-fg);
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    input[type='checkbox'][juiceCheckbox],
    input[type='checkbox'][juiceCheckbox]::after { transition: none; }
    input[type='checkbox'][juiceCheckbox]:enabled:active,
    label:active > input[type='checkbox'][juiceCheckbox]:enabled { transform: none; }
  }
  /* Forced colours (Windows contrast themes) drop backgrounds and masks: hand the box back to the native checkbox. */
  @media (forced-colors: active) {
    input[type='checkbox'][juiceCheckbox] { appearance: auto; border: 0; background: none; transform: none; }
    input[type='checkbox'][juiceCheckbox]::after { display: none; }
  }
`;

@Component({ selector: 'juice-checkbox-styles', template: '', styles: CHECKBOX_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceCheckboxStyles {}

/**
 * Styled native checkbox: keyboard, form and screen-reader behaviour stay the platform's. `indeterminate` sets the DOM
 * property (it has no attribute). Wrap it in a `<label>` with its text after it (the label then gets the 14px type and 8px
 * gap), or give it `aria-label`.
 */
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
