import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { JuiceIconButton } from '../button/button';
import { expectAxeCleanEverywhere, installTokens } from '../testing.spec';
import { JuiceCount, JuiceCountTone } from './count';

@Component({
  imports: [JuiceCount, JuiceIconButton],
  template: `
    <button juiceIconButton style="position: relative" [attr.aria-label]="'Notifications, ' + n() + ' unread'">
      <svg width="16" height="16" aria-hidden="true"><circle cx="8" cy="8" r="6" /></svg><juice-count class="juice-count--corner" [value]="n()" [tone]="tone()" />
    </button>
  `,
})
class Host {
  n = signal(3);
  tone = signal<JuiceCountTone>('accent');
}

describe('JuiceCount', () => {
  let f: ComponentFixture<Host>;
  const count = () => (f.nativeElement as HTMLElement).querySelector<HTMLElement>('juice-count')!;

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('shows the number, hidden from screen readers (the control says it)', () => {
    expect(count().textContent).toBe('3');
    expect(count().getAttribute('aria-hidden')).toBe('true');
    expect(getComputedStyle(count()).display).not.toBe('none'); // inline-flex, or flex as an item of the button
  });

  it('caps at 99+ and hides at 0', () => {
    f.componentInstance.n.set(250);
    f.detectChanges();
    expect(count().textContent).toBe('99+');
    f.componentInstance.n.set(0);
    f.detectChanges();
    expect(getComputedStyle(count()).display).toBe('none');
  });

  it('the default tone is the accent pair, not the Failing one', () => {
    const accent = getComputedStyle(count()).backgroundColor;
    f.componentInstance.tone.set('bad');
    f.detectChanges();
    expect(getComputedStyle(count()).backgroundColor).not.toBe(accent);
  });

  it('passes axe in light and dark for every accent, in every tone', async () => {
    for (const tone of ['accent', 'neutral', 'bad'] as const) {
      f.componentInstance.tone.set(tone);
      f.detectChanges();
      await expectAxeCleanEverywhere(() => f.nativeElement);
    }
  });
});
