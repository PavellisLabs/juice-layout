import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuiceSwitch } from './switch';

@Component({
  imports: [JuiceSwitch, ReactiveFormsModule],
  template: `
    <div class="col" style="width: 360px">
      <label id="on"><input type="checkbox" juiceSwitch [formControl]="notify" /> Page on-call</label>
      <label id="off"><input type="checkbox" juiceSwitch /> Weekly digest</label>
      <label id="dis-on"><input type="checkbox" juiceSwitch checked disabled /> Locked on</label>
      <label id="dis-off"><input type="checkbox" juiceSwitch disabled /> Locked off</label>
      <span style="display:inline-block;padding:30px"><input type="checkbox" juiceSwitch id="solo" aria-label="Mute" /></span>
    </div>
  `,
})
class Host {
  notify = new FormControl(true);
}

describe('JuiceSwitch', () => {
  let f: ComponentFixture<Host>;
  const input = (id: string) => (f.nativeElement as HTMLElement).querySelector<HTMLInputElement>(`#${id} input, input#${id}`)!;
  const thumbX = (el: Element) => getComputedStyle(el).backgroundPosition.split(',')[0].trim();

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a native checkbox announced as a switch, bound by forms', () => {
    const el = input('on');
    expect(el.getAttribute('role')).toBe('switch');
    expect(el.checked).toBeTrue();
    el.click();
    expect(f.componentInstance.notify.value).toBeFalse();
    f.componentInstance.notify.setValue(true);
    f.detectChanges();
    expect(el.checked).toBeTrue();
  });

  it('draws the thumb at the start when off and at the end when on', () => {
    // Chrome reports the resolved positions: the inset from the start when off, 100% minus the inset when on.
    expect(thumbX(input('off'))).toMatch(/^2px /);
    expect(thumbX(input('on'))).toMatch(/^calc\(100% - 2px\) /);
  });

  it('on and off stay apart when disabled, and disabled shows not-allowed', () => {
    const on = getComputedStyle(input('dis-on')).backgroundColor;
    const off = getComputedStyle(input('dis-off')).backgroundColor;
    expect(on).not.toBe(off);
    expect(getComputedStyle(input('dis-on')).cursor).toBe('not-allowed');
  });

  it('offers 24px targets with a mouse and 44px with touch, labelled or alone', async () => {
    expectTargetsAtLeast(f.nativeElement, 24);
    await withPointer('touch', () => expectTargetsAtLeast(f.nativeElement, 44));
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
