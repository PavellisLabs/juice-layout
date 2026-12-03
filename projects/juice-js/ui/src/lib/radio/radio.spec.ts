import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuiceRadio, JuiceRadioGroup } from './radio';

@Component({
  imports: [JuiceRadio, JuiceRadioGroup, ReactiveFormsModule],
  template: `
    <juice-radio-group id="a" label="Severity" [(value)]="severity" [disabled]="groupDisabled()">
      <label><input type="radio" juiceRadio value="low" /> Low</label>
      <label><input type="radio" juiceRadio value="medium" disabled /> Medium</label>
      <label><input type="radio" juiceRadio value="high" /> High</label>
    </juice-radio-group>
    <juice-radio-group id="b" aria-label="Channel" orientation="horizontal" [formControl]="channel">
      <label><input type="radio" juiceRadio value="email" /> Email</label>
      <label><input type="radio" juiceRadio value="sms" /> SMS</label>
    </juice-radio-group>
  `,
})
class Host {
  severity = signal<string | null>('high');
  groupDisabled = signal(false);
  channel = new FormControl<string | null>('sms');
}

describe('JuiceRadioGroup', () => {
  let f: ComponentFixture<Host>;
  const group = (id: string) => (f.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`)!;
  const radios = (id: string) => Array.from(group(id).querySelectorAll<HTMLInputElement>('input[type=radio]'));

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a radiogroup named by its label, giving its radios one name', () => {
    expect(group('a').getAttribute('role')).toBe('radiogroup');
    const labelId = group('a').getAttribute('aria-labelledby')!;
    expect(document.getElementById(labelId)!.textContent).toBe('Severity');
    const names = new Set(radios('a').map((r) => r.name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe(radios('b')[0].name);
  });

  it('checks the radio of its value and binds both ways with [(value)]', () => {
    expect(radios('a').map((r) => r.checked)).toEqual([false, false, true]);
    radios('a')[0].click();
    f.detectChanges();
    expect(f.componentInstance.severity()).toBe('low');
    f.componentInstance.severity.set('high');
    f.detectChanges();
    expect(radios('a')[2].checked).toBeTrue();
  });

  it('binds a form control, and disabling the control disables every radio', () => {
    expect(radios('b')[1].checked).toBeTrue();
    radios('b')[0].click();
    expect(f.componentInstance.channel.value).toBe('email');
    f.componentInstance.channel.disable();
    f.detectChanges();
    expect(radios('b').every((r) => r.disabled)).toBeTrue();
    expect(group('b').getAttribute('aria-disabled')).toBe('true');
    f.componentInstance.channel.enable();
    f.detectChanges();
    expect(radios('b').every((r) => !r.disabled)).toBeTrue();
  });

  it('keeps a radio disabled on its own when the group is enabled, also after the group was disabled and enabled', () => {
    expect(radios('a')[1].disabled).toBeTrue();
    f.componentInstance.groupDisabled.set(true);
    f.detectChanges();
    expect(radios('a').every((r) => r.disabled)).toBeTrue();
    f.componentInstance.groupDisabled.set(false);
    f.detectChanges();
    expect(radios('a').map((r) => r.disabled)).toEqual([false, true, false]);
  });

  it('the form control is touched only when the focus leaves the group, not between its radios', () => {
    radios('b')[0].focus();
    radios('b')[1].focus();
    expect(f.componentInstance.channel.touched).toBeFalse();
    radios('b')[1].blur();
    expect(f.componentInstance.channel.touched).toBeTrue();
  });

  it('lays a horizontal group out in a row', () => {
    const options = group('b').querySelector('.juice-radio-group__options')!;
    expect(getComputedStyle(options).flexDirection).toBe('row');
  });

  it('offers 24px targets with a mouse and 44px with touch', async () => {
    expectTargetsAtLeast(f.nativeElement, 24);
    await withPointer('touch', () => expectTargetsAtLeast(f.nativeElement, 44));
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
