import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { expectAxeCleanEverywhere, expectTargetsAtLeast, installTokens, withPointer } from '../testing.spec';
import { JuiceSegment, JuiceSegmented } from './segmented';

@Component({
  imports: [JuiceSegment, JuiceSegmented, ReactiveFormsModule],
  template: `
    <juice-segmented id="a" aria-label="Show" [(value)]="show">
      <button juiceSegment value="all">All</button>
      <button juiceSegment value="unread">Unread</button>
      <button juiceSegment value="muted" disabled>Muted</button>
      <button juiceSegment value="archived">Archived</button>
    </juice-segmented>
    <juice-segmented id="b" aria-label="Range" [formControl]="range">
      <button juiceSegment value="1h">1h</button>
      <button juiceSegment value="24h">24h</button>
    </juice-segmented>
  `,
})
class Host {
  show = signal<string | null>('unread');
  range = new FormControl<string | null>('24h');
}

function key(target: Element, k: string, keyCode: number): void {
  const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
  Object.defineProperty(e, 'keyCode', { get: () => keyCode });
  target.dispatchEvent(e);
}

describe('JuiceSegmented', () => {
  let f: ComponentFixture<Host>;
  const group = (id: string) => (f.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`)!;
  const segs = (id: string) => Array.from(group(id).querySelectorAll<HTMLButtonElement>('[juiceSegment]'));

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a radiogroup of radio buttons with the selected one checked and the only tab stop', () => {
    expect(group('a').getAttribute('role')).toBe('radiogroup');
    expect(segs('a').map((s) => s.getAttribute('role'))).toEqual(['radio', 'radio', 'radio', 'radio']);
    expect(segs('a').map((s) => s.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false', 'false']);
    expect(segs('a').map((s) => s.getAttribute('tabindex'))).toEqual(['-1', '0', '-1', '-1']);
    expect(segs('a')[2].getAttribute('aria-disabled')).toBe('true');
  });

  it('a click selects, two-way; a disabled segment does nothing', () => {
    segs('a')[0].click();
    f.detectChanges();
    expect(f.componentInstance.show()).toBe('all');
    segs('a')[2].click();
    f.detectChanges();
    expect(f.componentInstance.show()).toBe('all');
  });

  it('arrows move and select, skipping the disabled segment; the tab stop follows', () => {
    segs('a')[1].focus();
    key(document.activeElement!, 'ArrowRight', 39);
    f.detectChanges();
    expect(document.activeElement).toBe(segs('a')[3]);
    expect(f.componentInstance.show()).toBe('archived');
    expect(segs('a').map((s) => s.getAttribute('tabindex'))).toEqual(['-1', '-1', '-1', '0']);
    key(document.activeElement!, 'Home', 36);
    f.detectChanges();
    expect(f.componentInstance.show()).toBe('all');
  });

  it('binds a form control; disabling it disables every segment', () => {
    expect(segs('b')[1].getAttribute('aria-checked')).toBe('true');
    segs('b')[0].click();
    expect(f.componentInstance.range.value).toBe('1h');
    f.componentInstance.range.disable();
    f.detectChanges();
    expect(segs('b').every((s) => s.getAttribute('aria-disabled') === 'true')).toBeTrue();
    segs('b')[1].click();
    expect(f.componentInstance.range.value).toBe('1h');
  });

  it('the form control is touched only when the focus leaves the group, not between its segments', () => {
    segs('b')[0].focus();
    segs('b')[1].focus();
    expect(f.componentInstance.range.touched).toBeFalse();
    segs('b')[1].blur();
    expect(f.componentInstance.range.touched).toBeTrue();
  });

  it('wraps on a narrow container instead of overflowing it', () => {
    group('a').style.maxWidth = '120px';
    f.detectChanges();
    expect(group('a').getBoundingClientRect().width).toBeLessThanOrEqual(120);
  });

  it('offers 24px targets with a mouse and 44px with touch', async () => {
    expectTargetsAtLeast(f.nativeElement, 24);
    await withPointer('touch', () => expectTargetsAtLeast(f.nativeElement, 44));
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});

// #94: segments from an @for get their value one view at a time, after earlier ones already read the group's tab stop.
@Component({
  imports: [JuiceSegment, JuiceSegmented],
  template: `
    <juice-segmented aria-label="Window" [(value)]="window">
      @for (w of windows; track w) { <button juiceSegment [value]="w">{{ w }}</button> }
    </juice-segmented>
  `,
})
class ForHost {
  windows = ['15m', '30m', '1h'];
  window = signal<string | null>('30m');
}

describe('JuiceSegmented with @for segments', () => {
  it('renders, checks the selected one and selects on click', () => {
    const f = TestBed.createComponent(ForHost);
    f.detectChanges();
    const segs = Array.from((f.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[juiceSegment]'));
    expect(segs.map((s) => s.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(segs.map((s) => s.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
    segs[2].click();
    f.detectChanges();
    expect(f.componentInstance.window()).toBe('1h');
  });
});
