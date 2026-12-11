import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Inbox } from 'lucide';
import { provideJuiceIcons } from '@juice-js/icons';
import { expectAxeCleanEverywhere } from '../testing.spec';
import {
  JuiceBadge,
  JuiceEmptyState,
  JuiceErrorState,
  JuiceLoadingState,
  JuiceProgress,
  JuiceSpinner,
} from './feedback';
import { JuiceButton } from '../button/button';

@Component({
  imports: [JuiceBadge, JuiceProgress, JuiceSpinner, JuiceEmptyState, JuiceLoadingState, JuiceErrorState, JuiceButton],
  template: `
    <juice-badge tone="ok">Healthy</juice-badge>
    <juice-badge tone="warn">Degraded</juice-badge>
    <juice-badge tone="bad">Down</juice-badge>
    <juice-badge tone="info">Info</juice-badge>
    <juice-badge tone="accent">New</juice-badge>
    <juice-badge>{{ text() }}</juice-badge>
    <juice-progress id="det" [value]="value()" label="Upload" />
    <juice-progress id="ind" label="Working" />
    <juice-spinner id="sp" size="lg" label="Fetching rows" />
    <juice-spinner id="brand1" variant="brand" />
    <juice-spinner id="brand2" variant="brand" label="Loading page" />
    <juice-empty-state icon="inbox" title="No items" description="Nothing here yet.">
      <button juiceButton variant="primary">Create</button>
    </juice-empty-state>
    <juice-empty-state id="noicon" title="Unknown icon" icon="nope" />
    <juice-loading-state label="Loading rules" />
    <juice-error-state [error]="error()" (retry)="retries = retries + 1" />
  `,
})
class Host {
  text = signal('Plain');
  value = signal<number | null>(40);
  error = signal<unknown>(new Error('Boom'));
  retries = 0;
}

describe('feedback parts', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideJuiceIcons({ inbox: Inbox })] }));

  function create() {
    if (!jasmine.isSpy(console.warn)) spyOn(console, 'warn');
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    return { f, el: f.nativeElement as HTMLElement };
  }

  it('badge reflects tone and renders markup as text', () => {
    const { f, el } = create();
    expect(el.querySelector('juice-badge')!.getAttribute('data-tone')).toBe('ok');
    f.componentInstance.text.set('<b>x</b> &amp;');
    f.detectChanges();
    const last = el.querySelectorAll('juice-badge')[5];
    expect(last.textContent).toBe('<b>x</b> &amp;');
    expect(last.querySelector('b')).toBeNull();
  });

  it('determinate progress exposes value, min and max', () => {
    const { f, el } = create();
    const p = el.querySelector('#det')!;
    expect(p.getAttribute('role')).toBe('progressbar');
    expect(p.getAttribute('aria-valuemin')).toBe('0');
    expect(p.getAttribute('aria-valuemax')).toBe('100');
    expect(p.getAttribute('aria-valuenow')).toBe('40');
    expect((p.firstElementChild as HTMLElement).style.width).toBe('40%');
    expect(p.hasAttribute('data-complete')).toBeFalse();
    f.componentInstance.value.set(250);
    f.detectChanges();
    expect(p.getAttribute('aria-valuenow')).toBe('100');
    expect(p.hasAttribute('data-complete')).toBeTrue();
    f.componentInstance.value.set(-5);
    f.detectChanges();
    expect(p.getAttribute('aria-valuenow')).toBe('0');
  });

  it('a small value is as wide as the bar is high, and 0 is empty', () => {
    const { f, el } = create();
    const p = el.querySelector<HTMLElement>('#det')!;
    p.style.width = '80px';
    p.style.setProperty('--juice-progress-height', '5px');
    const bar = p.firstElementChild as HTMLElement;
    f.componentInstance.value.set(2);
    f.detectChanges();
    expect(bar.getBoundingClientRect().width).toBe(5);
    f.componentInstance.value.set(0);
    f.detectChanges();
    expect(bar.getBoundingClientRect().width).toBe(0);
  });

  it('progress without a value is indeterminate: no aria-valuenow', () => {
    const { f, el } = create();
    const p = el.querySelector('#ind')!;
    expect(p.hasAttribute('aria-valuenow')).toBeFalse();
    expect(p.hasAttribute('data-indeterminate')).toBeTrue();
    f.componentInstance.value.set(null);
    f.detectChanges();
    expect(el.querySelector('#det')!.hasAttribute('aria-valuenow')).toBeFalse();
  });

  it('spinner is a status with a readable label', () => {
    const { el } = create();
    const s = el.querySelector('#sp')!;
    expect(s.getAttribute('role')).toBe('status');
    expect(s.textContent).toContain('Fetching rows');
    expect(s.getAttribute('data-size')).toBe('lg');
    const mark = s.querySelector('svg.juice-spinner__mark')!;
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(mark.querySelectorAll('rect.juice-spinner__bar').length).toBe(3);
    expect(mark.querySelector('circle.juice-spinner__dot')).toBeTruthy();
    expect(s.getAttribute('data-variant')).toBe('waterfall');
  });

  it('brand spinner draws the logo loader, keeps its label, and gives each spinner its own gradients', () => {
    const { el } = create();
    const [a, b] = ['#brand1', '#brand2'].map((id) => el.querySelector(id)!);
    expect(a.getAttribute('data-variant')).toBe('brand');
    expect(a.getAttribute('role')).toBe('status');
    expect(b.textContent).toContain('Loading page');
    const mark = a.querySelector('svg.juice-spinner__mark')!;
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(mark.querySelector('.juice-spinner__arc')).toBeTruthy();
    expect(mark.querySelector('path.juice-spinner__outer')).toBeTruthy();
    expect(mark.querySelector('path.juice-spinner__inner')).toBeTruthy();
    expect(mark.querySelector('circle.juice-spinner__point')).toBeTruthy();
    expect(mark.querySelector('rect.juice-spinner__bar')).toBeNull();
    const ids = [...el.querySelectorAll('juice-spinner [id]')].map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(a.querySelector('.juice-spinner__arc path')!.getAttribute('stroke')).toBe(`url(#${a.querySelector('linearGradient')!.id})`);
  });

  it('empty state shows icon, title, description and the projected action', () => {
    const { el } = create();
    const e = el.querySelector('juice-empty-state')!;
    expect(e.querySelector('juice-icon svg')).toBeTruthy();
    expect(e.textContent).toContain('No items');
    expect(e.textContent).toContain('Nothing here yet.');
    expect(e.querySelector('button')!.textContent).toContain('Create');
  });

  it('empty state with an unknown icon draws the fallback icon, never a blank', () => {
    spyOn(console, 'warn');
    const { el } = create();
    const icon = el.querySelector('#noicon juice-icon')!;
    expect(icon.hasAttribute('data-icon-fallback')).toBeTrue();
    expect(icon.querySelector('svg')).toBeTruthy();
  });

  it('loading state announces its label', () => {
    const { el } = create();
    const l = el.querySelector('juice-loading-state')!;
    expect(l.querySelector('[role=status]')!.textContent).toContain('Loading rules');
  });

  it('error state is an alert with the message and emits retry', () => {
    const { f, el } = create();
    const e = el.querySelector('juice-error-state')!;
    expect(e.getAttribute('role')).toBe('alert');
    expect(e.textContent).toContain('Boom');
    e.querySelector('button')!.click();
    expect(f.componentInstance.retries).toBe(1);
    f.componentInstance.error.set({ secret: 'x' });
    f.detectChanges();
    expect(e.textContent).not.toContain('secret');
  });

  it('passes axe in light and dark for every accent', async () => {
    await expectAxeCleanEverywhere(() => create().el);
  });
});
