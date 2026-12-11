import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { expectAxeCleanEverywhere, installTokens, resetTheme, setTheme } from '../testing.spec';
import { JuiceChartFrame, JuiceChartState, chartTheme } from './chart';

@Component({
  imports: [JuiceChartFrame],
  template: `
    <juice-chart-frame label="Tỷ lệ lỗi" [state]="state()" summary="Tỷ lệ lỗi tăng từ 1% lên 3% trong 10 phút.">
      <span juiceChartMeta>Learning · 3 of 7 days</span>
      <button juiceChartActions type="button">Show as table</button>
      <svg width="100%" height="100%" role="presentation"><line x1="0" y1="80%" x2="100%" y2="20%" stroke="currentColor" /></svg>
    </juice-chart-frame>
  `,
})
class Host {
  state = signal<JuiceChartState>('loading');
}

describe('JuiceChartFrame', () => {
  let f: ComponentFixture<Host>;
  const el = () => f.nativeElement as HTMLElement;

  beforeAll(installTokens);
  beforeEach(() => {
    f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
  });
  afterEach(() => f.nativeElement.remove());

  it('is a figure captioned by its label, with a summary for screen readers', () => {
    expect(el().querySelector('figure > figcaption')!.textContent!.trim()).toMatch(/^Tỷ lệ lỗi/);
    expect(el().querySelector('figure > p[juiceVisuallyHidden]')!.textContent).toContain('3%');
  });

  it('puts a meta element in the caption and an action at its end, outside the caption and the plot', () => {
    const caption = el().querySelector('figcaption')!;
    expect(caption.querySelector('[juiceChartMeta]')).not.toBeNull();
    expect(caption.textContent).toContain('3 of 7 days');
    const action = el().querySelector('.juice-chart__actions > button')!;
    expect(caption.contains(action)).toBeFalse();
    expect(el().querySelector('.juice-chart__plot')!.contains(action)).toBeFalse();
    const [c, a] = [caption.getBoundingClientRect(), action.getBoundingClientRect()];
    expect(a.left).toBeGreaterThanOrEqual(c.right - 1); // on the caption's row, at its end
    expect(Math.abs(a.top + a.height / 2 - (c.top + c.height / 2))).toBeLessThan(c.height);
  });

  it('loading shows the spinner, labelled with the chart, centred in the plot area', () => {
    const spinner = el().querySelector<HTMLElement>('.juice-chart__body juice-spinner')!;
    expect(spinner.getAttribute('role')).toBe('status');
    expect(spinner.getAttribute('data-size')).toBe('lg');
    expect(spinner.textContent).toContain('Tỷ lệ lỗi');
    expect(el().querySelector('juice-progress')).toBeNull();
  });

  it('keeps its height across loading, empty, error and ready, showing the plot only when ready', () => {
    const body = el().querySelector<HTMLElement>('.juice-chart__body')!;
    const height = body.offsetHeight;
    expect(height).toBeGreaterThan(100);
    for (const s of ['empty', 'error', 'ready'] as const) {
      f.componentInstance.state.set(s);
      f.detectChanges();
      expect(body.offsetHeight).withContext(s).toBe(height);
    }
    expect(getComputedStyle(el().querySelector('.juice-chart__plot')!).visibility).toBe('visible');
    f.componentInstance.state.set('error');
    f.detectChanges();
    expect(el().querySelector('[role=alert]')!.textContent).toContain('could not be loaded');
    expect(getComputedStyle(el().querySelector('.juice-chart__plot')!).visibility).toBe('hidden');
  });

  it('chartTheme resolves the tokens to hex for the element\'s scheme, and follows a theme switch', () => {
    setTheme('light');
    const light = chartTheme(el());
    expect(light.series.length).toBe(5);
    expect(light.series.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBeTrue();
    expect(light.series[0]).toBe('#2563eb');
    expect(light.bandEdge).toBe('#8e8e97');
    expect([light.band, light.reference, light.marker, light.crosshair].every((c) => /^#[0-9a-f]{6}$/.test(c))).toBeTrue();
    setTheme('dark');
    const dark = chartTheme(el());
    expect(dark.series[0]).toBe('#338ced');
    expect(dark.bandEdge).toBe('#76767f');
    expect(dark.band).not.toBe(light.band);
    resetTheme();
    expect(el().querySelectorAll('span[hidden]').length).toBe(0); // the probe is not left behind
  });

  it('chartTheme resolves each token as a probe of its own would, from two style computations', () => {
    const reads = spyOn(window, 'getComputedStyle').and.callThrough();
    for (const scheme of ['light', 'dark'] as const) {
      setTheme(scheme);
      reads.calls.reset();
      const theme = chartTheme(el());
      expect(reads.calls.count()).withContext(scheme).toBe(2);
      const one = (token: string) => { // one token at a time on `color`, as chartTheme read them before
        const span = el().appendChild(document.createElement('span'));
        span.style.color = `var(${token})`;
        const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!;
        ctx.fillStyle = getComputedStyle(span).color;
        ctx.fillRect(0, 0, 1, 1);
        span.remove();
        return `#${[...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      };
      expect(theme).withContext(scheme).toEqual({
        text: one('--juice-chart-text'), grid: one('--juice-chart-grid'), series: [1, 2, 3, 4, 5].map((n) => one(`--juice-color-chart-${n}`)),
        band: one('--juice-color-chart-band'), bandEdge: one('--juice-color-chart-band-edge'), reference: one('--juice-color-chart-reference'),
        marker: one('--juice-color-chart-marker'), crosshair: one('--juice-color-chart-crosshair'),
      });
    }
    resetTheme();
  });

  it('chartTheme without a 2D canvas (jsdom, a server) gives the colours as the browser computes them', () => {
    setTheme('light');
    spyOn(HTMLCanvasElement.prototype, 'getContext').and.returnValue(null);
    expect(chartTheme(el()).series[0]).toBe('rgb(37, 99, 235)'); // #2563eb
    resetTheme();
  });

  it('passes axe in light and dark for every accent, loading and ready', async () => {
    await expectAxeCleanEverywhere(() => f.nativeElement);
    f.componentInstance.state.set('ready');
    f.detectChanges();
    await expectAxeCleanEverywhere(() => f.nativeElement);
  });
});
