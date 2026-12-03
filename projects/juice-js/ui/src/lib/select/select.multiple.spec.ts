import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { JuiceField } from '../field/field';
import { expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuiceOption, JuiceSelect } from './select';

@Component({
  imports: [JuiceSelect, JuiceOption, JuiceField, ReactiveFormsModule],
  template: `
    <juice-field label="Channels">
      <juice-select multiple placeholder="Choose channels" [(value)]="channels">
        <juice-option value="email">Email</juice-option>
        <juice-option value="sms">SMS</juice-option>
        <juice-option value="push" disabled>Push (soon)</juice-option>
        <juice-option value="slack">Slack</juice-option>
        <juice-option value="teams">Teams</juice-option>
      </juice-select>
    </juice-field>
    <juice-select id="form" multiple label="Teams" [formControl]="teams">
      <juice-option value="a">Payments</juice-option>
      <juice-option value="b">Platform</juice-option>
    </juice-select>
  `,
})
class Host {
  channels = signal<unknown>(['sms']);
  teams = new FormControl<string[] | null>(null);
}

function key(target: Element, k: string, keyCode: number): void {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'keyCode', { get: () => keyCode });
  target.dispatchEvent(e);
}

describe('JuiceSelect multiple', () => {
  let f: ComponentFixture<Host>;
  const trigger = (sel = 'juice-field juice-select') =>
    (f.nativeElement as HTMLElement).querySelector<HTMLElement>(`${sel} .juice-select__trigger`)!;
  const options = () => Array.from(document.querySelectorAll<HTMLElement>('.juice-select-panel juice-option'));
  const open = () => {
    trigger().click();
    f.detectChanges();
  };

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a multiselectable listbox whose options show a box, checked for the chosen ones', () => {
    open();
    expect(document.querySelector('.juice-select-panel')!.getAttribute('aria-multiselectable')).toBe('true');
    expect(options().map((o) => o.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false', 'false']);
    expect(options().every((o) => !!o.querySelector('.juice-option__box'))).toBeTrue();
  });

  it('a click toggles an option and keeps the list open; the value keeps the options\' order', () => {
    open();
    options()[3].click();
    options()[0].click();
    f.detectChanges();
    expect(f.componentInstance.channels()).toEqual(['email', 'sms', 'slack']);
    expect(document.querySelector('.juice-select-panel')).toBeTruthy();
    options()[1].click();
    f.detectChanges();
    expect(f.componentInstance.channels()).toEqual(['email', 'slack']);
  });

  it('Space toggles the active option; a disabled option cannot be chosen; Escape closes', () => {
    trigger().focus();
    key(trigger(), 'ArrowDown', 40);
    f.detectChanges(); // opens on the first chosen option (SMS)
    key(trigger(), ' ', 32);
    f.detectChanges();
    expect(f.componentInstance.channels()).toEqual([]);
    key(trigger(), 'ArrowDown', 40); // skips the disabled Push
    key(trigger(), ' ', 32);
    f.detectChanges();
    expect(f.componentInstance.channels()).toEqual(['slack']);
    key(trigger(), 'Escape', 27);
    f.detectChanges();
    expect(document.querySelector('.juice-select-panel')).toBeNull();
  });

  it('the trigger names the first two and "+N", with every choice in its title', () => {
    f.componentInstance.channels.set(['email', 'sms', 'slack', 'teams']);
    f.detectChanges();
    const value = trigger().querySelector('.juice-select__value')!;
    expect(value.textContent!.trim()).toBe('Email, SMS +2');
    expect(value.getAttribute('title')).toBe('Email, SMS, Slack, Teams');
    // A screen reader hears every choice and the count, not the cut text.
    expect(value.getAttribute('aria-hidden')).toBe('true');
    expect(trigger().querySelector('.juice-select__spoken')!.textContent!.trim()).toBe('Email, SMS, Slack, Teams (4 selected)');
    f.componentInstance.channels.set([]);
    f.detectChanges();
    expect(value.textContent!.trim()).toBe('Choose channels');
  });

  it('keeps chosen values that have no option (still loading, filtered out) when another is toggled', () => {
    f.componentInstance.channels.set(['sms', 'webhook']);
    f.detectChanges();
    open();
    options()[0].click();
    f.detectChanges();
    expect(f.componentInstance.channels()).toEqual(['email', 'sms', 'webhook']);
    options()[1].click();
    f.detectChanges();
    expect(f.componentInstance.channels()).toEqual(['email', 'webhook']);
  });

  it('binds a form control; null reads as no choice', () => {
    const t = trigger('#form');
    t.click();
    f.detectChanges();
    options()[1].click();
    expect(f.componentInstance.teams.value).toEqual(['b']);
  });

  it('passes axe open, in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(async () => {
      if (!document.querySelector('.juice-select-panel')) open();
      return [f.nativeElement, document.querySelector('.cdk-overlay-container') ?? f.nativeElement];
    });
  });
});
