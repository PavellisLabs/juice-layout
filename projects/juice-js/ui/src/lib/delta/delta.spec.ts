import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuiceDelta, JuiceDeltaFormat, JuiceDeltaTone } from './delta';

@Component({
  imports: [JuiceDelta],
  template: `<juice-delta [from]="from()" [to]="to()" [format]="format()" [relative]="relative()" [tone]="tone()" label="Error rate" />`,
})
class Host {
  from = signal<number | null>(0.004);
  to = signal<number | null>(0.021);
  format = signal<JuiceDeltaFormat>('percent');
  relative = signal(false);
  tone = signal<JuiceDeltaTone>('neutral');
}

@Component({
  imports: [JuiceDelta],
  template: '<juice-delta [from]="0.004" [to]="null">Not enough data (120 of 500 requests)</juice-delta>',
})
class WithText {}

describe('JuiceDelta', () => {
  let f: ComponentFixture<Host>;
  const el = () => f.nativeElement.querySelector('juice-delta') as HTMLElement;
  const shown = () => el().querySelector('[aria-hidden=true]')?.textContent!.replace(/\s+/g, ' ').trim();
  const spoken = () => el().querySelector('[juiceVisuallyHidden]')?.textContent!.trim();
  const set = (patch: Partial<{ from: number | null; to: number | null; format: JuiceDeltaFormat; relative: boolean; tone: JuiceDeltaTone }>) => {
    for (const [k, v] of Object.entries(patch)) (f.componentInstance as any)[k].set(v);
    f.detectChanges();
  };

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('shows a rise in points with both values, and says it in words', () => {
    expect(shown()).toBe('▲ +1.7 pp (0.4% → 2.1%)');
    expect(spoken()).toBe('Error rate up 1.7 points, from 0.4% to 2.1%');
  });

  it('shows a fall, a relative change and no change', () => {
    set({ from: 41, to: 35, format: 'ms' });
    expect(shown()).toBe('▼ −6 ms (41 ms → 35 ms)');
    expect(spoken()).toBe('Error rate down 6 ms, from 41 ms to 35 ms');
    set({ relative: true });
    expect(shown()).toBe('▼ −14.6% (41 ms → 35 ms)');
    set({ to: 41 });
    expect(shown()).toBe('= no change (41 ms → 41 ms)');
    expect(spoken()).toBe('Error rate unchanged from 41 ms to 41 ms');
  });

  it('takes a formatter of its own', () => {
    set({ from: 1200, to: 1500, format: (v: number) => `${v} req/s` });
    expect(shown()).toBe('▲ +300 req/s (1200 req/s → 1500 req/s)');
  });

  it('never shows a number when a value is missing: its content, or "Not enough data"', () => {
    set({ to: null });
    expect(el().textContent!.trim()).toBe('Not enough data');
    expect(el().textContent).not.toMatch(/\d/);
    const w = TestBed.createComponent(WithText);
    w.detectChanges();
    expect((w.nativeElement as HTMLElement).textContent!.trim()).toBe('Not enough data (120 of 500 requests)');
  });

  it('is neutral unless the host sets a tone', () => {
    const color = () => getComputedStyle(el()).color;
    const neutral = color();
    set({ tone: 'warn' });
    expect(el().dataset['tone']).toBe('warn');
    expect(color()).not.toBe(neutral);
  });

  it('passes axe in light and dark for every accent, in every tone', async () => {
    for (const tone of ['neutral', 'ok', 'warn', 'bad'] as const) {
      set({ tone });
      await expectAxeCleanEverywhere(() => f.nativeElement);
    }
  });
});
