import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere } from '../testing.spec';
import { JuiceCheckbox } from './checkbox';

@Component({
  imports: [JuiceCheckbox],
  template: `
    <label><input type="checkbox" juiceCheckbox [indeterminate]="ind()" /> Select all</label>
    <label><input type="checkbox" juiceCheckbox checked /> Checked</label>
    <label><input type="checkbox" juiceCheckbox disabled /> Disabled</label>
    <label><input type="checkbox" juiceCheckbox disabled checked /> Disabled checked</label>
  `,
})
class Host {
  ind = signal(true);
}

describe('JuiceCheckbox', () => {
  it('drives the indeterminate DOM property', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const cb = f.nativeElement.querySelector('input') as HTMLInputElement;
    expect(cb.indeterminate).toBeTrue();
    f.componentInstance.ind.set(false);
    f.detectChanges();
    expect(cb.indeterminate).toBeFalse();
  });

  it('toggles by keyboard-equivalent click and clears indeterminate natively', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const cb = f.nativeElement.querySelector('input') as HTMLInputElement;
    cb.click();
    expect(cb.checked).toBeTrue();
    expect(cb.indeterminate).toBeFalse();
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => {
      const f = TestBed.createComponent(Host);
      f.detectChanges();
      return f.nativeElement;
    });
  });

  it('sizes the box at 16px and gives its label 14px regular type with an 8px gap', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    document.body.appendChild(f.nativeElement);
    const label = f.nativeElement.querySelector('label') as HTMLElement;
    const box = label.querySelector('input') as HTMLInputElement;
    const ls = getComputedStyle(label);
    expect(getComputedStyle(box).width).toBe('16px');
    expect(getComputedStyle(box).height).toBe('16px');
    expect(ls.fontSize).toBe('14px');
    expect(ls.fontWeight).toBe('400');
    expect(ls.columnGap).toBe('8px');
    f.nativeElement.remove();
  });

  it('keeps disabled checked and disabled unchecked apart: a filled box with its mark versus an empty one', () => {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    document.body.appendChild(f.nativeElement);
    const [, , off, on] = Array.from(f.nativeElement.querySelectorAll('input')) as HTMLInputElement[];
    expect(getComputedStyle(off).backgroundColor).not.toBe(getComputedStyle(on).backgroundColor);
    expect(getComputedStyle(off, '::after').opacity).toBe('0');
    expect(getComputedStyle(on, '::after').opacity).toBe('1');
    f.nativeElement.remove();
  });
});
