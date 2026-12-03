import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { JuiceField } from '../field/field';
import { axeViolations, expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuiceOption, JuiceSelect } from './select';

@Component({
  imports: [JuiceSelect, JuiceOption, JuiceField, ReactiveFormsModule],
  template: `
    <juice-field label="Fruit" hint="Pick one">
      <juice-select placeholder="Choose a fruit" [formControl]="ctrl">
        <juice-option value="apple">Apple</juice-option>
        <juice-option value="banana" disabled>Banana</juice-option>
        <juice-option value="cherry">Cherry</juice-option>
        <juice-option value="date">Date</juice-option>
        <juice-option value="markup">{{ markup() }}</juice-option>
      </juice-select>
    </juice-field>
  `,
})
class Host {
  ctrl = new FormControl<string | null>(null);
  markup = signal('<b>Fig</b> &amp; co');
}

@Component({
  imports: [JuiceSelect, JuiceOption],
  template: `
    <div id="scroller" style="height: 120px; overflow: auto; border: 1px solid #000">
      <div style="height: 400px"></div>
      <juice-select id="s" label="Scrolled" placeholder="Pick">
        <juice-option value="a">A</juice-option>
        <juice-option value="b">B</juice-option>
      </juice-select>
      <div style="height: 400px"></div>
    </div>
  `,
})
class ScrollHost {}

const tick = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('JuiceSelect', () => {
  beforeEach(() => installTokens());

  function setup() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const trigger = f.nativeElement.querySelector('button[role=combobox]') as HTMLButtonElement;
    trigger.focus();
    return { f, trigger };
  }

  function press(f: ComponentFixture<unknown>, el: Element, key: string, init: KeyboardEventInit = {}): KeyboardEvent {
    const e = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    // The CDK key manager reads the legacy keyCode for arrows and Home/End, which a synthetic event leaves at 0.
    const codes: Record<string, number> = { ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35, PageDown: 34, PageUp: 33 };
    if (codes[key]) Object.defineProperty(e, 'keyCode', { get: () => codes[key] });
    el.dispatchEvent(e);
    f.detectChanges();
    return e;
  }

  const panel = () => document.querySelector('.juice-select-panel') as HTMLElement | null;
  const active = (t: HTMLElement) => document.getElementById(t.getAttribute('aria-activedescendant') ?? '-')?.textContent?.trim();

  it('shows the placeholder and combobox semantics when closed', () => {
    const { trigger } = setup();
    expect(trigger.textContent).toContain('Choose a fruit');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(panel()).toBeNull();
  });

  for (const key of ['ArrowDown', 'Enter', ' ']) {
    it(`opens on ${JSON.stringify(key)} and the first enabled option is active`, () => {
      const { f, trigger } = setup();
      const e = press(f, trigger, key);
      expect(e.defaultPrevented).toBeTrue();
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(panel()).toBeTruthy();
      expect(panel()!.getAttribute('role')).toBe('listbox');
      expect(trigger.getAttribute('aria-controls')).toBe(panel()!.id);
      expect(active(trigger)).toBe('Apple');
    });
  }

  it('opens on a click and toggles closed on the next click', () => {
    const { f, trigger } = setup();
    trigger.click();
    f.detectChanges();
    expect(panel()).toBeTruthy();
    trigger.click();
    f.detectChanges();
    expect(panel()).toBeNull();
  });

  it('skips disabled options with the arrow keys and cannot choose them', () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'ArrowDown');
    expect(active(trigger)).toBe('Cherry');
    (document.querySelector('juice-option[aria-disabled=true]') as HTMLElement).click();
    f.detectChanges();
    expect(f.componentInstance.ctrl.value).toBeNull();
    expect(panel()).toBeTruthy();
  });

  it('Home and End jump to the first and last enabled options', () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'End');
    expect(active(trigger)).toContain('Fig');
    press(f, trigger, 'Home');
    expect(active(trigger)).toBe('Apple');
  });

  it('typeahead moves to the matching option', async () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'd');
    await tick(300);
    f.detectChanges();
    expect(active(trigger)).toBe('Date');
  });

  it('Enter selects the active option, updates the form value and shows its text', () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'Enter');
    expect(f.componentInstance.ctrl.value).toBe('cherry');
    expect(trigger.textContent).toContain('Cherry');
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('a click on an option selects it', () => {
    const { f, trigger } = setup();
    trigger.click();
    f.detectChanges();
    const opts = document.querySelectorAll<HTMLElement>('juice-option');
    opts[3].click();
    f.detectChanges();
    expect(f.componentInstance.ctrl.value).toBe('date');
    expect(document.activeElement).toBe(trigger);
  });

  it('Escape closes without selecting and keeps focus on the trigger', () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'Escape');
    expect(panel()).toBeNull();
    expect(f.componentInstance.ctrl.value).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('Tab closes and does not select', () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    press(f, trigger, 'Tab');
    expect(panel()).toBeNull();
    expect(f.componentInstance.ctrl.value).toBeNull();
  });

  it('closes on an outside click', () => {
    const { f } = setup();
    f.nativeElement.querySelector('button').click();
    f.detectChanges();
    expect(panel()).toBeTruthy();
    document.body.click();
    f.detectChanges();
    expect(panel()).toBeNull();
  });

  it('an unknown written value shows the placeholder, and a known one shows its text', () => {
    const { f, trigger } = setup();
    f.componentInstance.ctrl.setValue('nope');
    f.detectChanges();
    expect(trigger.textContent).toContain('Choose a fruit');
    f.componentInstance.ctrl.setValue('apple');
    f.detectChanges();
    expect(trigger.textContent).toContain('Apple');
    f.componentInstance.ctrl.setValue(null);
    f.detectChanges();
    expect(trigger.textContent).toContain('Choose a fruit');
  });

  it('opening with a value starts on the selected option', () => {
    const { f, trigger } = setup();
    f.componentInstance.ctrl.setValue('date');
    f.detectChanges();
    press(f, trigger, 'ArrowDown');
    expect(active(trigger)).toBe('Date');
    expect(document.querySelector('juice-option[aria-selected=true]')!.textContent).toContain('Date');
  });

  it('a disabled form control does not open', () => {
    const { f, trigger } = setup();
    f.componentInstance.ctrl.disable();
    f.detectChanges();
    expect(trigger.disabled).toBeTrue();
    trigger.click();
    f.detectChanges();
    expect(panel()).toBeNull();
  });

  it('is named by the surrounding field label and described by its hint', () => {
    const { f, trigger } = setup();
    const label = f.nativeElement.querySelector('label') as HTMLLabelElement;
    expect(label.getAttribute('for')).toBe(trigger.id);
    expect(f.nativeElement.querySelector('#' + trigger.getAttribute('aria-describedby')).textContent).toContain('Pick one');
  });

  it('option text with markup renders as text, in the list and in the trigger', () => {
    const { f, trigger } = setup();
    f.componentInstance.ctrl.setValue('markup');
    f.detectChanges();
    expect(trigger.textContent).toContain('<b>Fig</b> &amp; co');
    expect(trigger.querySelector('b')).toBeNull();
    press(f, trigger, 'ArrowDown');
    const opt = document.querySelectorAll('juice-option')[4];
    expect(opt.querySelector('b')).toBeNull();
    expect(opt.textContent).toBe('<b>Fig</b> &amp; co');
  });

  it('places the overlay against the trigger inside a scrolled container', async () => {
    const f = TestBed.createComponent(ScrollHost);
    f.detectChanges();
    const scroller = f.nativeElement.querySelector('#scroller') as HTMLElement;
    scroller.scrollTop = 380;
    await tick(20);
    const trigger = f.nativeElement.querySelector('button[role=combobox]') as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    f.detectChanges();
    await tick(50);
    const t = trigger.getBoundingClientRect();
    const p = panel()!.getBoundingClientRect();
    const below = Math.abs(p.top - t.bottom) <= 8;
    const above = Math.abs(p.bottom - t.top) <= 8;
    expect(below || above).withContext(`trigger ${t.top}-${t.bottom}, panel ${p.top}-${p.bottom}`).toBeTrue();
    expect(Math.abs(p.left - t.left)).toBeLessThanOrEqual(2);
  });

  it('passes axe closed and open, in light and dark for every accent', async () => {
    let previous: ComponentFixture<Host> | undefined;
    await expectAxeCleanEverywhere(async () => {
      previous?.destroy();
      const f = (previous = TestBed.createComponent(Host));
      f.detectChanges();
      const trigger = f.nativeElement.querySelector('button[role=combobox]') as HTMLButtonElement;
      const closed = await axeViolations(f.nativeElement);
      expect(closed).withContext('closed').toEqual([]);
      trigger.focus();
      press(f, trigger, 'ArrowDown');
      await tick(30);
      return [f.nativeElement, document.querySelector('.cdk-overlay-container')!];
    });
  });

  it('opens a list as wide as its trigger, never narrower', () => {
    const { f, trigger } = setup();
    document.body.appendChild(f.nativeElement);
    (f.nativeElement as HTMLElement).style.width = '420px';
    press(f, trigger, 'ArrowDown');
    expect(panel()!.getBoundingClientRect().width).toBeGreaterThanOrEqual(trigger.getBoundingClientRect().width - 1);
    press(f, trigger, 'Escape');
    f.nativeElement.remove();
  });

  it('marks the selected option with a check and keeps it at normal weight', () => {
    const { f, trigger } = setup();
    f.componentInstance.ctrl.setValue('cherry');
    f.detectChanges();
    press(f, trigger, 'ArrowDown');
    const selected = document.querySelector('juice-option[aria-selected="true"]') as HTMLElement;
    expect(selected.textContent!.trim()).toBe('Cherry');
    expect(selected.querySelector('.juice-option__check')).not.toBeNull();
    expect(document.querySelectorAll('.juice-option__check').length).toBe(1);
    expect(getComputedStyle(selected).fontWeight).toBe('400');
    press(f, trigger, 'Escape');
  });

  it('PageDown and PageUp move through the list', () => {
    const { f, trigger } = setup();
    press(f, trigger, 'ArrowDown');
    expect(active(trigger)).toBe('Apple');
    press(f, trigger, 'PageDown');
    expect(active(trigger)).not.toBe('Apple');
    press(f, trigger, 'PageUp');
    expect(active(trigger)).toBe('Apple');
    press(f, trigger, 'Escape');
  });

  it('shows the open state on the trigger and takes the field status edge', () => {
    const { f, trigger } = setup();
    expect(trigger.hasAttribute('data-status')).toBeFalse();
    press(f, trigger, 'ArrowDown');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(getComputedStyle(trigger).boxShadow).not.toBe('none');
    press(f, trigger, 'Escape');
  });

  it('carries the colour scheme of a dark region into the overlay', () => {
    const { f, trigger } = setup();
    (f.nativeElement as HTMLElement).style.colorScheme = 'dark';
    press(f, trigger, 'ArrowDown');
    expect(getComputedStyle(panel()!).colorScheme).toBe('dark');
    press(f, trigger, 'Escape');
  });
});
