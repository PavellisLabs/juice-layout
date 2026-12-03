import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JUICE_CONTAINER } from '../responsive/breakpoints';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuicePageEvent, JuicePaginator } from './paginator';

@Component({
  imports: [JuicePaginator],
  template: `
    <div id="counted" [style.width.px]="width()">
      <juice-paginator [length]="length()" [(pageIndex)]="page" [(pageSize)]="size" [pageSizeOptions]="[20, 50, 100]" (page)="events.push($event)" />
    </div>
    <div id="cursor"><juice-paginator label="Log pages" [length]="null" [hasNext]="more()" [(pageIndex)]="cursorPage" /></div>
  `,
})
class Host {
  width = signal(720);
  length = signal(134);
  page = signal(0);
  size = signal(20);
  cursorPage = signal(0);
  more = signal(true);
  events: JuicePageEvent[] = [];
}

describe('JuicePaginator', () => {
  let f: ComponentFixture<Host>;
  const box = (id: string) => (f.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`)!;
  const button = (id: string, label: string) => box(id).querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  const range = (id: string) => box(id).querySelector('.juice-paginator__range')!.textContent!.trim();

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a labelled navigation landmark that shows and announces the range', () => {
    expect(box('counted').querySelector('nav')!.getAttribute('aria-label')).toBe('Pagination');
    expect(range('counted')).toBe('1–20 of 134');
    expect(box('counted').querySelector('[aria-live="polite"]')!.textContent).toBe('1–20 of 134');
  });

  it('first and previous are disabled on the first page; next, last, previous and first move and report', () => {
    expect(button('counted', 'First page').disabled).toBeTrue();
    expect(button('counted', 'Previous page').disabled).toBeTrue();
    button('counted', 'Next page').click();
    f.detectChanges();
    expect(range('counted')).toBe('21–40 of 134');
    button('counted', 'Last page').click();
    f.detectChanges();
    expect(range('counted')).toBe('121–134 of 134');
    expect(button('counted', 'Next page').disabled).toBeTrue();
    button('counted', 'First page').click();
    f.detectChanges();
    expect(f.componentInstance.events.map((e) => e.pageIndex)).toEqual([1, 6, 0]);
  });

  it('a new page size keeps the first row in view', () => {
    f.componentInstance.page.set(3); // rows 61–80
    f.detectChanges();
    const select = f.debugElement.query((d) => d.name === 'juice-paginator').componentInstance as JuicePaginator;
    (select as unknown as { setSize(n: number): void }).setSize(50);
    f.detectChanges();
    expect(f.componentInstance.size()).toBe(50);
    expect(f.componentInstance.page()).toBe(1); // rows 51–100 hold row 61
    expect(range('counted')).toBe('51–100 of 134');
  });

  it('a shrinking length moves a page past the end back to the last page, and reports it', () => {
    f.componentInstance.page.set(6); // 121–134
    f.detectChanges();
    f.componentInstance.length.set(30);
    f.detectChanges();
    expect(f.componentInstance.page()).toBe(1);
    expect(range('counted')).toBe('21–30 of 30');
    expect(f.componentInstance.events.at(-1)).toEqual({ pageIndex: 1, pageSize: 20 });
  });

  it('a length of 0 (data still loading) keeps a restored page, and reports nothing', () => {
    f.componentInstance.length.set(0);
    f.componentInstance.page.set(5); // restored from the URL
    f.detectChanges();
    f.componentInstance.length.set(134);
    f.detectChanges();
    expect(f.componentInstance.page()).toBe(5);
    expect(range('counted')).toBe('101–120 of 134');
    expect(f.componentInstance.events).toEqual([]);
  });

  it('when the pressed button becomes disabled (last page), the focus stays in the paginator', async () => {
    const last = button('counted', 'Last page');
    last.focus();
    last.click();
    f.detectChanges();
    await f.whenStable();
    expect(last.disabled).toBeTrue();
    expect(document.activeElement).toBe(button('counted', 'Previous page'));
  });

  it('cursor paging: "Page n", next while hasNext, no first or last', () => {
    expect(range('cursor')).toBe('Page 1');
    expect(button('cursor', 'First page')).toBeNull();
    button('cursor', 'Next page').click();
    f.detectChanges();
    expect(range('cursor')).toBe('Page 2');
    f.componentInstance.more.set(false);
    f.detectChanges();
    expect(button('cursor', 'Next page').disabled).toBeTrue();
    expect(button('cursor', 'Previous page').disabled).toBeFalse();
  });

  it(`in a narrow container (< ${JUICE_CONTAINER.sm}) first, last and the size label give way`, () => {
    f.componentInstance.width.set(320);
    f.detectChanges();
    expect(getComputedStyle(button('counted', 'First page')).display).toBe('none');
    expect(getComputedStyle(box('counted').querySelector('.juice-paginator__size-label')!).display).toBe('none');
    expect(box('counted').scrollWidth).toBeLessThanOrEqual(320);
  });

  it('keeps 24px targets with a mouse and 44px with touch', async () => {
    expectTargetsAtLeast(box('counted'), 24);
    await withPointer('touch', () => expectTargetsAtLeast(box('counted'), 44));
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
