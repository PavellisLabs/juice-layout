import { Dialog } from '@angular/cdk/dialog';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { JuiceResponsive } from '../responsive/responsive';
import { installTokens } from '../testing.spec';
import { JuiceDialog } from './dialog';

@Component({ template: `<h2 id="t">Route alerts</h2><p>Body</p><button type="button">Done</button>` })
class Body {}

function setup(size: 'mobile' | 'tablet' | 'desktop') {
  TestBed.configureTestingModule({
    providers: [{
      provide: JuiceResponsive,
      useValue: { mobile: signal(size === 'mobile'), tablet: signal(size === 'tablet'), desktop: signal(size === 'desktop') },
    }],
  });
  return TestBed.inject(JuiceDialog);
}
const pane = () => document.querySelector<HTMLElement>('.cdk-overlay-pane.juice-dialog')!;
const settle = () => new Promise((r) => setTimeout(r, 30));

describe('JuiceDialog', () => {
  beforeAll(installTokens);
  afterEach(() => TestBed.inject(Dialog).closeAll());

  it('on a desktop: centred, its size, a margin to the screen edge, the CDK focus trap and labelling', async () => {
    setup('desktop').open(Body, { size: 'sm', ariaLabelledBy: 't' });
    await settle();
    const p = pane();
    expect(p.classList).toContain('juice-dialog--dialog');
    expect(p.classList).toContain('juice-dialog--sm');
    expect(p.getBoundingClientRect().width).toBeLessThanOrEqual(400);
    const container = p.querySelector('.cdk-dialog-container')!;
    expect(container.getAttribute('role')).toBe('dialog');
    expect(container.getAttribute('aria-labelledby')).toBe('t');
    expect(container.contains(document.activeElement)).toBeTrue();
  });

  it('on a phone, by default: the whole screen, no radius', async () => {
    setup('mobile').open(Body, { ariaLabelledBy: 't' });
    await settle();
    const r = pane().getBoundingClientRect();
    expect(pane().classList).toContain('juice-dialog--fullscreen');
    expect(Math.round(r.top)).toBe(0);
    expect(Math.round(r.left)).toBe(0);
    expect(Math.round(r.width)).toBeGreaterThanOrEqual(document.documentElement.clientWidth); // the whole screen (the test page may have a scrollbar)
    expect(getComputedStyle(pane().querySelector('.cdk-dialog-container')!).borderTopLeftRadius).toBe('0px');
  });

  it('on a phone as a sheet: full width at the bottom edge, rounded on top only, a backdrop', async () => {
    setup('mobile').open(Body, { mobile: 'sheet', ariaLabel: 'Route to a team' });
    await settle();
    const r = pane().getBoundingClientRect();
    expect(pane().classList).toContain('juice-dialog--sheet');
    expect(Math.round(r.bottom)).toBe(window.innerHeight);
    const cs = getComputedStyle(pane().querySelector('.cdk-dialog-container')!);
    expect(cs.borderTopLeftRadius).not.toBe('0px');
    expect(cs.borderBottomLeftRadius).toBe('0px');
    expect(document.querySelector('.juice-dialog-backdrop')).toBeTruthy();
  });

  it('a one-line confirmation can stay a centred dialog on a phone; a tablet gets the smaller margin', async () => {
    setup('mobile').open(Body, { mobile: 'dialog', size: 'sm' });
    await settle();
    expect(pane().classList).toContain('juice-dialog--dialog');
    TestBed.inject(Dialog).closeAll();
    TestBed.resetTestingModule();
    setup('tablet').open(Body, {});
    await settle();
    expect(pane().classList).toContain('juice-dialog--tablet');
  });

  it('placed at the end: a drawer at the end edge under the header, the rest of the height, over a light scrim; full screen on a phone', async () => {
    setup('desktop').open(Body, { placement: 'end', ariaLabel: 'Notifications' });
    await settle();
    const r = pane().getBoundingClientRect();
    const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--juice-header-height')) * 16;
    expect(pane().classList).toContain('juice-dialog--drawer');
    expect(Math.round(r.right)).toBe(document.documentElement.clientWidth);
    expect(Math.round(r.top)).toBe(Math.round(header));
    expect(Math.round(r.bottom)).toBe(window.innerHeight);
    expect(Math.round(r.width)).toBe(440); // --juice-drawer-width, 27.5rem
    expect(document.querySelector('.juice-dialog-backdrop--light')).toBeTruthy();
    TestBed.inject(Dialog).closeAll();
    TestBed.resetTestingModule();
    setup('mobile').open(Body, { placement: 'end', ariaLabel: 'Notifications' });
    await settle();
    expect(pane().classList).toContain('juice-dialog--fullscreen');
  });
});
