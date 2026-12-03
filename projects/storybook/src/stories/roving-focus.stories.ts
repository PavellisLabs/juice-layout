import { Component, ViewEncapsulation, signal } from '@angular/core';
import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { JuiceRovingFocus, JuiceRovingItem } from '@juice-js/ui';
import { themePanels } from '../support/theme-panels';

/**
 * The roving focus foundation the radio group, tabs, segmented control and paginator build on: the group is one tab stop, arrows move
 * (skipping the disabled item), Home and End jump, a letter finds an item. This bare demo selects as the focus moves, as a radio
 * group does. The real radio group comes with G3.
 */
@Component({
  selector: 'juice-roving-demo',
  imports: [JuiceRovingFocus, JuiceRovingItem],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="rv-group" role="radiogroup" aria-label="Severity" juiceRovingFocus orientation="both" [activeIndex]="checked()"
      (activeChange)="checked.set($event)">
      @for (o of options; track o.name; let i = $index) {
        <span class="rv-item" role="radio" juiceRovingItem [juiceRovingItemDisabled]="o.disabled"
          [attr.aria-checked]="checked() === i" [attr.aria-disabled]="o.disabled || null" (click)="!o.disabled && checked.set(i)">
          <span class="rv-dot" aria-hidden="true"></span>{{ o.name }}
        </span>
      }
    </div>
  `,
  styles: `
    .rv-group { display: flex; flex-wrap: wrap; gap: 8px; }
    .rv-item { display: inline-flex; align-items: center; gap: 8px; min-height: max(32px, var(--juice-target-size)); padding: 0 12px;
      border: 1px solid var(--juice-selection-border); border-radius: var(--juice-radius-md); background: var(--juice-selection-bg);
      color: var(--juice-selection-label-fg); font: var(--juice-text-md) var(--juice-font-sans); cursor: pointer; }
    .rv-item[aria-checked='true'] { border-color: var(--juice-selection-checked-bg); }
    .rv-item[aria-disabled='true'] { color: var(--juice-selection-label-disabled-fg); border-color: var(--juice-selection-disabled-border); cursor: not-allowed; }
    .rv-item:focus-visible { outline: 2px solid var(--juice-selection-focus-ring); outline-offset: 2px; }
    .rv-dot { width: 10px; height: 10px; border-radius: 50%; border: 1px solid var(--juice-selection-border); }
    .rv-item[aria-checked='true'] .rv-dot { border-color: var(--juice-selection-checked-bg); background: var(--juice-selection-checked-bg); }
  `,
})
class RovingDemo {
  readonly options = [
    { name: 'Low', disabled: false },
    { name: 'Medium', disabled: true },
    { name: 'High', disabled: false },
    { name: 'Critical', disabled: false },
  ];
  readonly checked = signal(2);
}

const meta: Meta = {
  title: 'Foundations/Roving focus',
  decorators: [moduleMetadata({ imports: [RovingDemo] })],
};
export default meta;

export const RadioGroupDemo: StoryObj = {
  render: () => ({ template: themePanels('<juice-roving-demo />') }),
};
