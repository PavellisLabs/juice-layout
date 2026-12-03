import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { JuiceResponsive } from '@juice-js/ui';
import { JuiceSidePanel } from './side-panel';

@Component({
  imports: [JuiceSidePanel],
  template: `<juice-side-panel [open]="true" label="Edit rule" [mobile]="mobile" [width]="width"><button type="button">Save</button></juice-side-panel>`,
})
class Host {
  mobile: 'sheet' | 'drawer' = 'sheet';
  width = 420;
}

function render(size: 'mobile' | 'tablet' | 'desktop', mobile: 'sheet' | 'drawer' = 'sheet', width = 420) {
  TestBed.configureTestingModule({
    providers: [{ provide: JuiceResponsive, useValue: { mobile: signal(size === 'mobile'), tablet: signal(size === 'tablet') } }],
  });
  const f = TestBed.createComponent(Host);
  f.componentInstance.mobile = mobile;
  f.componentInstance.width = width;
  f.detectChanges();
  return (f.nativeElement as HTMLElement).querySelector<HTMLElement>('.juice-side-panel__panel')!.getBoundingClientRect();
}
const vw = () => document.documentElement.clientWidth;

describe('JuiceSidePanel sizes per workspace', () => {
  it('desktop: its width, never over 480px', () => {
    expect(Math.round(render('desktop', 'sheet', 420).width)).toBe(Math.min(420, vw()));
    TestBed.resetTestingModule();
    expect(Math.round(render('desktop', 'sheet', 900).width)).toBe(Math.min(480, vw()));
  });

  it('tablet: at most 80% of the screen', () => {
    expect(render('tablet', 'sheet', 2000).width).toBeLessThanOrEqual(vw() * 0.8 + 1);
  });

  it('phone, sheet: the whole screen, as tall as the visible viewport', () => {
    const r = render('mobile', 'sheet');
    // 100vw: a phone has no layout scrollbar; the test page may, so compare with innerWidth.
    expect(Math.round(r.width)).toBe(window.innerWidth);
    expect(Math.round(r.top)).toBe(0);
    expect(Math.round(r.height)).toBe(window.innerHeight);
  });

  it('phone, drawer: at most 320px and always leaves 48px of page beside it', () => {
    const r = render('mobile', 'drawer');
    expect(r.width).toBeLessThanOrEqual(320);
    expect(r.width).toBeLessThanOrEqual(vw() - 48);
  });
});
