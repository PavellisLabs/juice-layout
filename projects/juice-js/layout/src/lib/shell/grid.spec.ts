import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JuiceGrid } from './primitives';

@Component({
  imports: [JuiceGrid],
  template: `<div [style.width.px]="width()"><juice-grid min="22.5rem">@for (i of [1, 2, 3, 4]; track i) { <div>{{ i }}</div> }</juice-grid></div>`,
})
class Host {
  width = signal(1400);
}

describe('JuiceGrid', () => {
  let f: ComponentFixture<Host>;
  const grid = () => (f.nativeElement as HTMLElement).querySelector<HTMLElement>('juice-grid')!;
  const columns = () => getComputedStyle(grid()).gridTemplateColumns.split(' ').length;

  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('fits as many min-wide columns as the row holds, down to one that never overflows a phone', () => {
    expect(columns()).toBe(3); // 1400 / 360
    f.componentInstance.width.set(768);
    f.detectChanges();
    expect(columns()).toBe(2);
    f.componentInstance.width.set(320);
    f.detectChanges();
    expect(columns()).toBe(1);
    expect(grid().scrollWidth).toBeLessThanOrEqual(320);
  });

  it('gaps on the spacing scale, 12px by default', () => {
    expect(grid().style.gap).toBe('var(--juice-space-3)');
  });
});
