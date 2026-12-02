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
});
