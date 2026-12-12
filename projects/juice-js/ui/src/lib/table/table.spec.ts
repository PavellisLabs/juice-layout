import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuiceTable, JuiceTableScroll } from './table';

@Component({
  imports: [JuiceTable, JuiceTableScroll],
  template: `
    <div [style.width.px]="width()">
      <juice-table-scroll label="Số liệu theo dịch vụ" stickyFirst style="max-block-size: 160px">
        <table juiceTable>
          <thead><tr><th>Dịch vụ</th><th juiceNum>Yêu cầu mỗi giây</th><th juiceNum>Tỷ lệ lỗi</th><th juiceNum>Độ trễ p95</th></tr></thead>
          <tbody>
            @for (i of rows; track i) { <tr><td>checkout-{{ i }}</td><td juiceNum>{{ i * 12 }}</td><td juiceNum>0.{{ i }}%</td><td juiceNum>{{ i * 40 }} ms</td></tr> }
          </tbody>
        </table>
      </juice-table-scroll>
    </div>
  `,
})
class Host {
  width = signal(320);
  rows = Array.from({ length: 12 }, (_, i) => i + 1);
}

@Component({
  imports: [JuiceTable, JuiceTableScroll],
  template: `<juice-table-scroll label="Small"><table juiceTable><tbody><tr><td>One</td><td juiceNum>1</td></tr></tbody></table></juice-table-scroll>`,
})
class FitsHost {}

/** ResizeObserver reports after layout: wait two frames. */
const frames = () => new Promise<void>(r => requestAnimationFrame(() => requestAnimationFrame(() => r())));

describe('JuiceTable and JuiceTableScroll', () => {
  let f: ComponentFixture<Host>;
  const el = () => f.nativeElement as HTMLElement;
  const region = () => el().querySelector<HTMLElement>('juice-table-scroll')!;

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a labelled region the keyboard can reach, scrolling sideways inside instead of overflowing the page', async () => {
    await frames();
    f.detectChanges();
    expect(region().getAttribute('role')).toBe('region');
    expect(region().getAttribute('aria-label')).toBe('Số liệu theo dịch vụ');
    expect(region().tabIndex).toBe(0);
    expect(region().scrollWidth).toBeGreaterThan(region().clientWidth);
    expect(el().querySelector<HTMLElement>('div')!.scrollWidth).toBeLessThanOrEqual(320);
  });

  it('is no tab stop and no landmark while its table fits, and both once it overflows', async () => {
    const small = TestBed.createComponent(FitsHost);
    document.body.appendChild(small.nativeElement);
    small.detectChanges();
    await frames();
    small.detectChanges();
    const box = (small.nativeElement as HTMLElement).querySelector<HTMLElement>('juice-table-scroll')!;
    expect([box.hasAttribute('tabindex'), box.hasAttribute('role'), box.hasAttribute('aria-label')]).toEqual([false, false, false]);
    box.style.inlineSize = '20px';
    await frames();
    small.detectChanges();
    expect([box.tabIndex, box.getAttribute('role'), box.getAttribute('aria-label')]).toEqual([0, 'region', 'Small']);
    small.nativeElement.remove();
  });

  it('lays a strip as tall as the header row over it, for the edge shadows the header would cover (#137)', async () => {
    await frames();
    const strip = getComputedStyle(region(), '::before');
    if (!CSS.supports('animation-timeline: scroll()')) { expect(strip.content).toBe('none'); return; }
    const header = region().querySelector('thead tr')!.getBoundingClientRect().height;
    expect(strip.position).toBe('sticky');
    expect(Math.abs(parseFloat(strip.height) - header)).toBeLessThan(1.5);
    const small = TestBed.createComponent(FitsHost);
    document.body.appendChild(small.nativeElement);
    small.detectChanges();
    // A table with no header gets no strip.
    expect(getComputedStyle((small.nativeElement as HTMLElement).querySelector('juice-table-scroll')!, '::before').content).toBe('none');
    small.nativeElement.remove();
  });

  it('keeps the header and the first column in view while it scrolls', () => {
    const header = el().querySelector<HTMLElement>('th:nth-child(2)')!;
    const first = el().querySelector<HTMLElement>('tbody td:first-child')!;
    const top = header.getBoundingClientRect().top;
    const left = first.getBoundingClientRect().left;
    region().scrollTop = 200;
    region().scrollLeft = 200;
    expect(header.getBoundingClientRect().top).toBeCloseTo(top, 0);
    expect(el().querySelector<HTMLElement>('tbody tr:nth-child(6) td:first-child')!.getBoundingClientRect().left).toBeCloseTo(left, 0);
  });

  it('aligns figures to the end', () => {
    expect(getComputedStyle(el().querySelector('td[juiceNum]')!).textAlign).toBe('end');
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
