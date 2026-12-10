import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { installTokens } from '../testing.spec';
import { JuiceTruncate } from './truncate';

@Component({
  imports: [JuiceTruncate],
  template: `<span id="t" juiceTruncate tabindex="0" style="display: block" [style.width.px]="width()">{{ text() }}</span>`,
})
class Host {
  text = signal('');
  width = signal(120);
}

@Component({
  imports: [JuiceTruncate],
  template: `@for (r of rows; track r) { <span juiceTruncate style="display: block; width: 80px">{{ r }}</span> }`,
})
class ManyHost {
  rows = Array.from({ length: 5000 }, (_, i) => `row ${i} ${'x'.repeat(i % 60)}`);
}

const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const bubble = () => document.querySelector<HTMLElement>('.juice-tooltip');

describe('JuiceTruncate', () => {
  let f: ComponentFixture<Host>;
  const el = () => (f.nativeElement as HTMLElement).querySelector<HTMLElement>('#t')!;

  /** Focuses the text (keyboard focus shows the tooltip at once) and returns the bubble's text, or null with none. */
  async function shown(text: string, width = 120): Promise<string | null> {
    f.componentInstance.text.set(text);
    f.componentInstance.width.set(width);
    f.detectChanges();
    el().focus();
    await wait();
    const out = bubble()?.textContent ?? null;
    el().blur();
    await wait();
    return out;
  }

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('cuts with an ellipsis on the element itself', () => {
    const cs = getComputedStyle(el());
    expect([cs.overflow, cs.textOverflow, cs.whiteSpace, cs.minInlineSize]).toEqual(['hidden', 'ellipsis', 'nowrap', '0px']);
  });

  it('truncate_tooltip_only_when_truncated, with the full text', async () => {
    const url = `https://Shop.Example.COM:443/${'orders/'.repeat(285)}?q=${'a'.repeat(5)}&b=2`.slice(0, 2000);
    const cut = [
      '0123456789abcdef'.repeat(4), // a 64-hex id
      url,
      'نص عربي طويل جدا يتجاوز عرض العمود بكثير',
      '👩‍👩‍👧‍👦👨‍💻🏳️‍🌈'.repeat(8),
      `tab\tnew\nline\u0000nul and more text past the edge`,
    ];
    for (const value of cut) {
      const text = await shown(value);
      expect(text).withContext(value.slice(0, 20)).toBe(el().textContent);
    }
    for (const value of ['', 'a', 'short']) expect(await shown(value)).withContext(`"${value}"`).toBeNull();
  });

  it('shows nothing when the text exactly fits', async () => {
    f.componentInstance.text.set('exactly fitting');
    f.componentInstance.width.set(1000);
    f.detectChanges();
    el().style.width = 'max-content';
    const fits = el().scrollWidth;
    expect(await shown('exactly fitting', fits)).toBeNull();
    expect(await shown('exactly fitting', fits - 2)).toBe('exactly fitting');
  });

  it('shows markup as text, never parsed', async () => {
    const markup = `<b>&amp;"'</b> ${'and a long tail '.repeat(4)}`;
    expect(await shown(markup)).toBe(markup);
    f.componentInstance.text.set(markup);
    f.detectChanges();
    el().focus();
    await wait();
    expect(bubble()!.querySelector('b')).toBeNull();
    el().blur();
  });
});

describe('JuiceTruncate in a long list', () => {
  it('truncate_has_no_observer_per_row (5,000 rows: no ResizeObserver, no document listener)', () => {
    const Original = window.ResizeObserver;
    let observers = 0;
    window.ResizeObserver = class extends Original {
      constructor(cb: ResizeObserverCallback) {
        super(cb);
        observers++;
      }
    };
    const keydown = spyOn(document, 'addEventListener').and.callThrough();
    try {
      const f = TestBed.createComponent(ManyHost);
      f.detectChanges();
      expect((f.nativeElement as HTMLElement).querySelectorAll('[juiceTruncate]').length).toBe(5000);
      expect(observers).toBe(0);
      expect(keydown.calls.allArgs().filter(([type]) => type === 'keydown').length).toBe(0);
      f.destroy();
    } finally {
      window.ResizeObserver = Original;
    }
  });
});
