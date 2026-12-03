import { Component, Directive, ViewEncapsulation } from '@angular/core';
import { loadStyles } from '../core/style-loader';

// The thumb is a background layer (a circle the size of --juice-switch-thumb-size) that slides from the start to the end of the
// track, so ::after stays free for the touch hit area. The track's 1px edge is the same control-border as an unchecked checkbox.
// (Plain string: styles must be static for the library build.)

const SWITCH_STYLES = `
  input[type='checkbox'][juiceSwitch] {
    --_thumb: var(--juice-switch-thumb-off);
    appearance: none;
    box-sizing: border-box;
    position: relative;
    flex: none;
    width: var(--juice-switch-track-width);
    height: var(--juice-switch-track-height);
    margin: 0;
    border: 1px solid var(--juice-switch-border);
    border-radius: var(--juice-switch-radius);
    background:
      radial-gradient(circle closest-side, var(--_thumb) calc(100% - 0.5px), transparent 100%) left var(--juice-switch-thumb-inset) center / var(--juice-switch-thumb-size) var(--juice-switch-thumb-size) no-repeat,
      var(--juice-switch-bg);
    vertical-align: middle;
    cursor: pointer;
    transition:
      background-color var(--juice-switch-duration) var(--juice-switch-ease),
      background-position var(--juice-switch-duration) var(--juice-switch-ease),
      border-color var(--juice-switch-duration) var(--juice-switch-ease);
  }
  /* On: the thumb at the end, in the checked mark's colour, on the checked fill. In RTL the ends swap. */
  input[type='checkbox'][juiceSwitch]:checked {
    --_thumb: var(--juice-switch-checked-fg);
    border-color: var(--juice-switch-checked-bg);
    background-color: var(--juice-switch-checked-bg);
    background-position: right var(--juice-switch-thumb-inset) center, 0 0;
  }
  input[type='checkbox'][juiceSwitch]:dir(rtl) { background-position: right var(--juice-switch-thumb-inset) center, 0 0; }
  input[type='checkbox'][juiceSwitch]:dir(rtl):checked { background-position: left var(--juice-switch-thumb-inset) center, 0 0; }

  /* Hover: the edge darkens when off, the fill deepens when on; the whole label is the target. */
  input[type='checkbox'][juiceSwitch]:enabled:hover,
  label:hover > input[type='checkbox'][juiceSwitch]:enabled { border-color: var(--juice-switch-hover-border); }
  input[type='checkbox'][juiceSwitch]:enabled:checked:hover,
  label:hover > input[type='checkbox'][juiceSwitch]:enabled:checked {
    border-color: var(--juice-switch-checked-hover-bg);
    background-color: var(--juice-switch-checked-hover-bg);
  }
  /* Pressed: the surface steps when off, the fill deepens when on. */
  input[type='checkbox'][juiceSwitch]:enabled:active,
  label:active > input[type='checkbox'][juiceSwitch]:enabled { background-color: var(--juice-switch-active-bg); }
  input[type='checkbox'][juiceSwitch]:enabled:checked:active,
  label:active > input[type='checkbox'][juiceSwitch]:enabled:checked {
    border-color: var(--juice-switch-checked-active-bg);
    background-color: var(--juice-switch-checked-active-bg);
  }

  input[type='checkbox'][juiceSwitch]:focus-visible { outline: 2px solid var(--juice-switch-focus-ring); outline-offset: 2px; }

  /* Disabled: off keeps its edge and a quiet thumb; on keeps a neutral fill and its thumb, so on and off stay apart. */
  input[type='checkbox'][juiceSwitch]:disabled {
    --_thumb: var(--juice-switch-thumb-disabled);
    border-color: var(--juice-switch-disabled-border);
    background-color: var(--juice-switch-disabled-bg);
    cursor: not-allowed;
  }
  input[type='checkbox'][juiceSwitch]:disabled:checked {
    --_thumb: var(--juice-switch-disabled-checked-fg);
    border-color: var(--juice-switch-disabled-checked-bg);
    background-color: var(--juice-switch-disabled-checked-bg);
  }

  /* A switch without a wrapping label still offers a target of --juice-target-size (24px mouse, 44px touch). */
  input[type='checkbox'][juiceSwitch]:not(label > *)::after {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, var(--juice-target-size));
    height: max(100%, var(--juice-target-size));
    transform: translate(-50%, -50%);
  }

  /* A <label> that wraps it: the label type and gap of the selection controls, the switch centred on the first line, and the
     row at least --juice-target-size tall. :where() keeps it at zero specificity. */
  :where(label:has(> input[type='checkbox'][juiceSwitch])) {
    display: inline-flex;
    align-items: flex-start;
    box-sizing: border-box;
    min-height: var(--juice-target-size);
    padding-block: max(0px, (var(--juice-target-size) - 1lh) / 2);
    gap: var(--juice-switch-label-gap);
    font-family: var(--juice-font-sans);
    font-size: var(--juice-switch-label-font-size);
    font-weight: var(--juice-switch-label-font-weight);
    line-height: var(--juice-switch-label-line-height);
    color: var(--juice-switch-label-fg);
    cursor: pointer;
  }
  :where(label:has(> input[type='checkbox'][juiceSwitch])) > input[type='checkbox'][juiceSwitch] {
    margin-block-start: calc((1lh - var(--juice-switch-track-height)) / 2);
  }
  :where(label:has(> input[type='checkbox'][juiceSwitch]:disabled)) {
    color: var(--juice-switch-label-disabled-fg);
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    input[type='checkbox'][juiceSwitch] { transition: none; }
  }
  /* Forced colours (Windows contrast themes) drop backgrounds: hand it back to the native checkbox, still announced as a switch. */
  @media (forced-colors: active) {
    input[type='checkbox'][juiceSwitch] { appearance: auto; width: auto; height: auto; border: 0; background: none; }
  }
`;

@Component({ selector: 'juice-switch-styles', template: '', styles: SWITCH_STYLES, encapsulation: ViewEncapsulation.None })
class JuiceSwitchStyles {}

/**
 * On/off switch for a setting that applies at once (not a form choice to submit: use a checkbox for that). A styled native checkbox
 * with `role="switch"`: Space toggles it, forms bind it as a checkbox (`[(ngModel)]`, `[formControl]`), and screen readers announce
 * "switch, on/off". Wrap it in a `<label>` with its text after it, or give it `aria-label`.
 *
 * ```html
 * <label><input type="checkbox" juiceSwitch [(ngModel)]="pageOnCall" /> Page on-call</label>
 * ```
 */
@Directive({
  selector: 'input[type=checkbox][juiceSwitch]',
  host: { role: 'switch' },
})
export class JuiceSwitch {
  constructor() {
    loadStyles(JuiceSwitchStyles);
  }
}
