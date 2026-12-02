import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Search, X } from 'lucide';
import axe from 'axe-core';
import { JuiceIcon } from './icon.component';
import { provideJuiceIcons } from './icons';

@Component({
  imports: [JuiceIcon],
  template: `<juice-icon [name]="name()" [label]="label()" [size]="size()" />`,
})
class Host {
  name = signal('search');
  label = signal('');
  size = signal<number | string>(16);
}

describe('JuiceIcon', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({ providers: [provideJuiceIcons({ search: Search }), provideJuiceIcons({ x: X })] }),
  );

  function create() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return { f, el: f.nativeElement.querySelector('juice-icon') as HTMLElement };
  }

  it('renders an inline currentColor svg, aria-hidden when decorative', () => {
    const { el } = create();
    const svg = el.querySelector('svg')!;
    expect(svg).toBeTruthy();
    expect(svg.getAttribute('stroke')).toBe('currentColor');
    expect(svg.children.length).toBeGreaterThan(0);
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.getAttribute('role')).toBeNull();
    expect(svg.style.width).toBe('16px');
  });

  it('exposes label as role=img and drops aria-hidden', () => {
    const { f, el } = create();
    f.componentInstance.label.set('Find');
    f.detectChanges();
    expect(el.getAttribute('role')).toBe('img');
    expect(el.getAttribute('aria-label')).toBe('Find');
    expect(el.getAttribute('aria-hidden')).toBeNull();
  });

  it('merges several provided sets and re-renders on name change', () => {
    const { f, el } = create();
    const before = el.innerHTML;
    f.componentInstance.name.set('x');
    f.detectChanges();
    expect(el.querySelector('svg')).toBeTruthy();
    expect(el.innerHTML).not.toBe(before);
  });

  it('renders empty and warns once in dev mode for an unknown name', () => {
    const warn = spyOn(console, 'warn');
    const f = TestBed.createComponent(Host);
    f.componentInstance.name.set('does-not-exist-' + Math.random());
    f.detectChanges();
    expect(f.nativeElement.querySelector('juice-icon').children.length).toBe(0);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('does not treat prototype keys as icons', () => {
    spyOn(console, 'warn');
    const f = TestBed.createComponent(Host);
    f.componentInstance.name.set('toString');
    f.detectChanges();
    expect(f.nativeElement.querySelector('juice-icon').children.length).toBe(0);
  });

  it('skips event-handler attributes and script tags from icon data', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideJuiceIcons({
          evil: [
            ['path', { d: 'M0 0', onload: 'alert(1)' }],
            ['script', {}],
          ],
        }),
      ],
    });
    const f = TestBed.createComponent(Host);
    f.componentInstance.name.set('evil');
    f.detectChanges();
    const svg = f.nativeElement.querySelector('svg');
    expect(svg.querySelector('script')).toBeNull();
    expect(svg.querySelector('path').hasAttribute('onload')).toBeFalse();
  });

  it('passes axe, decorative and labelled', async () => {
    const { f } = create();
    f.componentInstance.label.set('Find');
    f.detectChanges();
    const r = await axe.run(f.nativeElement);
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });
});
