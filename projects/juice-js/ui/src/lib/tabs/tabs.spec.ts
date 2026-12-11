import { Dir } from '@angular/cdk/bidi';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuiceTab, JuiceTabs } from './tabs';

@Component({
  imports: [Dir, JuiceTabs, JuiceTab],
  template: `
    <div [style.width.px]="width()" [dir]="dir()">
      <juice-tabs label="Service" [(selected)]="tab">
        <juice-tab value="overview" label="Tổng quan dịch vụ">Overview body</juice-tab>
        <juice-tab value="operations" label="Các thao tác">Operations body</juice-tab>
        <juice-tab value="traces" label="Dấu vết phân tán">Traces body</juice-tab>
      </juice-tabs>
    </div>
  `,
})
class Host {
  tab = signal<string | null>(null);
  width = signal(720);
  dir = signal<'ltr' | 'rtl'>('ltr');
}

const CODES: Record<string, number> = { ArrowLeft: 37, ArrowRight: 39, Home: 36, End: 35 };
function key(target: Element, k: string): void {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'keyCode', { get: () => CODES[k] }); // the CDK key manager reads keyCode
  target.dispatchEvent(e);
}

describe('JuiceTabs', () => {
  let f: ComponentFixture<Host>;
  const el = () => f.nativeElement as HTMLElement;
  const tabs = () => Array.from(el().querySelectorAll<HTMLButtonElement>('[role=tab]'));
  const panels = () => Array.from(el().querySelectorAll<HTMLElement>('[role=tabpanel]'));

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('wires a labelled tablist to its panels; the first tab is selected when none is', () => {
    expect(el().querySelector('[role=tablist]')!.getAttribute('aria-label')).toBe('Service');
    tabs().forEach((t, i) => {
      expect(t.getAttribute('aria-controls')).toBe(panels()[i].id);
      expect(panels()[i].getAttribute('aria-labelledby')).toBe(t.id);
    });
    expect(tabs().map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(panels().map((p) => p.hidden)).toEqual([false, true, true]);
    expect(tabs().map((t) => t.tabIndex)).toEqual([0, -1, -1]);
  });

  it('a click selects and reports the value', () => {
    tabs()[2].click();
    f.detectChanges();
    expect(f.componentInstance.tab()).toBe('traces');
    expect(panels().map((p) => p.hidden)).toEqual([true, true, false]);
  });

  it('manual activation: the arrows move the focus only; Enter selects; Home and End jump; RTL swaps the arrows', () => {
    tabs()[0].focus();
    key(tabs()[0], 'ArrowRight');
    f.detectChanges();
    expect(document.activeElement).toBe(tabs()[1]);
    expect(f.componentInstance.tab()).toBeNull();
    (document.activeElement as HTMLButtonElement).click(); // what Enter or Space does on a button
    f.detectChanges();
    expect(f.componentInstance.tab()).toBe('operations');
    key(tabs()[1], 'End');
    expect(document.activeElement).toBe(tabs()[2]);
    key(tabs()[2], 'Home');
    expect(document.activeElement).toBe(tabs()[0]);
    f.componentInstance.dir.set('rtl');
    f.detectChanges();
    key(tabs()[0], 'ArrowLeft');
    expect(document.activeElement).toBe(tabs()[1]);
  });

  it('in a narrow container the list scrolls sideways, labels whole, and the selected tab comes into view', async () => {
    f.componentInstance.width.set(200);
    f.componentInstance.tab.set('traces');
    f.detectChanges();
    await f.whenStable();
    const list = el().querySelector<HTMLElement>('[role=tablist]')!;
    expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    expect(el().scrollWidth).toBeLessThanOrEqual(el().clientWidth + 1);
    expect(tabs().every((t) => t.scrollWidth <= t.clientWidth + 1)).toBeTrue();
    const l = list.getBoundingClientRect();
    const t = tabs()[2].getBoundingClientRect();
    expect(t.left).toBeGreaterThanOrEqual(l.left - 1);
    expect(t.right).toBeLessThanOrEqual(l.right + 1);
  });

  it('fades the edge where tabs are hidden, and neither edge when all fit', async () => {
    // A ResizeObserver reports after the frame's callbacks: wait two.
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    const list = () => el().querySelector<HTMLElement>('[role=tablist]')!;
    const edges = () => [list().classList.contains('juice-tabs__list--more-start'), list().classList.contains('juice-tabs__list--more-end')];
    f.componentInstance.width.set(200);
    f.detectChanges();
    await frame();
    f.detectChanges();
    expect(edges()).toEqual([false, true]);
    list().scrollLeft = list().scrollWidth;
    await frame();
    f.detectChanges();
    expect(edges()).toEqual([true, false]);
    f.componentInstance.width.set(720);
    f.detectChanges();
    await frame();
    f.detectChanges();
    expect(edges()).toEqual([false, false]);
    expect(list().dataset['juiceScroll']).toBe('x');
  });

  it('a tab the arrows focus scrolls into view clear of the edge fade, not only the selected one', async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    const list = el().querySelector<HTMLElement>('[role=tablist]')!;
    f.componentInstance.width.set(200);
    f.detectChanges();
    await frame();
    const tabs = [...el().querySelectorAll<HTMLElement>('[role=tab]')];
    const last = tabs[tabs.length - 1];
    last.focus();
    await frame();
    const fade = parseFloat(getComputedStyle(list).scrollPaddingInlineEnd);
    expect(fade).toBeGreaterThan(0);
    expect(last.getBoundingClientRect().right).toBeLessThanOrEqual(list.getBoundingClientRect().right + 1);
    expect(last.getAttribute('aria-selected')).toBe('false');
  });

  it('keeps 24px targets with a mouse and 44px with touch', async () => {
    expectTargetsAtLeast(el(), 24);
    await withPointer('touch', () => expectTargetsAtLeast(el(), 44));
  });

  it("the shown panel starts the page header's gap (12px) below the tab bar, a first child's top margin not added; a hidden one stays hidden", () => {
    const [shown, hidden] = panels();
    shown.innerHTML = '<p>First</p>';
    expect(getComputedStyle(shown).paddingTop).toBe('12px');
    expect(shown.getBoundingClientRect().top).toBe(el().querySelector('[role=tablist]')!.getBoundingClientRect().bottom);
    expect(getComputedStyle(shown.firstElementChild!).marginTop).toBe('0px');
    expect(getComputedStyle(hidden).display).toBe('none');
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
