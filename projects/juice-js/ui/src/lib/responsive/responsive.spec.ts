import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { JUICE_BREAKPOINTS, JUICE_MEDIA } from './breakpoints';
import { JuiceResponsive, provideJuiceResponsive } from './responsive';
import { installTokens } from '../testing.spec';

/** matchMedia doubles per query; `set` changes one and fires its listeners. */
function fakeMedia(initial: Partial<Record<keyof typeof JUICE_MEDIA, boolean>>) {
  const state = new Map<string, { matches: boolean; listeners: ((e: MediaQueryListEvent) => void)[] }>();
  for (const [k, q] of Object.entries(JUICE_MEDIA)) state.set(q, { matches: !!initial[k as keyof typeof JUICE_MEDIA], listeners: [] });
  spyOn(window, 'matchMedia').and.callFake((q: string) => {
    const s = state.get(q) ?? { matches: false, listeners: [] };
    return {
      get matches() { return s.matches; },
      addEventListener: (_: string, l: (e: MediaQueryListEvent) => void) => s.listeners.push(l),
      removeEventListener: () => { s.listeners = []; },
    } as unknown as MediaQueryList;
  });
  return {
    set(k: keyof typeof JUICE_MEDIA, matches: boolean) {
      const s = state.get(JUICE_MEDIA[k])!;
      s.matches = matches;
      s.listeners.forEach((l) => l({ matches } as MediaQueryListEvent));
    },
  };
}
const html = () => document.documentElement;
const press = (pointerType: string) => document.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType, bubbles: true }));

describe('JuiceResponsive', () => {
  afterEach(() => html().removeAttribute('data-pointer'));

  it('derives the range from the generated queries, right at construction', () => {
    const media = fakeMedia({ mobile: true });
    const r = TestBed.inject(JuiceResponsive);
    expect(r.size()).toBe('mobile');
    expect(r.mobile()).toBeTrue();
    media.set('mobile', false);
    media.set('tablet', true);
    expect(r.size()).toBe('tablet');
    media.set('tablet', false);
    expect(r.size()).toBe('desktop');
    expect(r.desktop()).toBeTrue();
  });

  it('uses em queries built from the px source', () => {
    expect(JUICE_MEDIA.mobile).toBe(`(width < ${JUICE_BREAKPOINTS.tablet / 16}em)`);
    expect(JUICE_MEDIA.desktop).toBe(`(width >= ${JUICE_BREAKPOINTS.desktop / 16}em)`);
  });

  it('is touch on a coarse primary pointer and fine on a mouse, without touching <html>', () => {
    fakeMedia({ coarse: true, anyCoarse: true });
    expect(TestBed.inject(JuiceResponsive).pointer()).toBe('touch');
    expect(html().hasAttribute('data-pointer')).toBeFalse(); // the CSS (pointer: coarse) layer does it
  });

  it('on a hybrid device follows the last input: touch, then mouse, and a pen counts as a mouse', () => {
    fakeMedia({ anyCoarse: true });
    const r = TestBed.inject(JuiceResponsive);
    expect(r.hybrid()).toBeTrue();
    expect(r.pointer()).toBe('fine');
    press('touch');
    expect(r.pointer()).toBe('touch');
    expect(html().getAttribute('data-pointer')).toBe('touch');
    press('touch');
    expect(html().getAttribute('data-pointer')).toBe('touch');
    press('pen');
    expect(r.pointer()).toBe('fine');
    expect(html().getAttribute('data-pointer')).toBe('fine');
  });

  it('clears the attribute it set when the device stops being hybrid (a laptop folded into a tablet), and on destroy (#52)', () => {
    const media = fakeMedia({ anyCoarse: true });
    const r = TestBed.inject(JuiceResponsive);
    press('touch');
    expect(html().getAttribute('data-pointer')).toBe('touch');
    media.set('coarse', true); // now coarse-primary: not hybrid
    TestBed.tick();
    expect(r.pointer()).toBe('touch');
    expect(html().hasAttribute('data-pointer')).toBeFalse(); // CSS (pointer: coarse) sizes it now
    media.set('coarse', false);
    TestBed.tick();
    press('pen');
    expect(html().getAttribute('data-pointer')).toBe('fine');
    TestBed.resetTestingModule();
    expect(html().hasAttribute('data-pointer')).toBeFalse();
  });

  it('leaves an attribute the app set itself', () => {
    html().setAttribute('data-pointer', 'fine');
    fakeMedia({});
    TestBed.inject(JuiceResponsive);
    TestBed.tick();
    TestBed.resetTestingModule();
    expect(html().getAttribute('data-pointer')).toBe('fine');
  });

  it('ignores the input type on a mouse-only device', () => {
    fakeMedia({});
    const r = TestBed.inject(JuiceResponsive);
    press('touch');
    expect(r.pointer()).toBe('fine');
    expect(html().hasAttribute('data-pointer')).toBeFalse();
  });

  it('a forced pointer wins and is written to <html>', () => {
    fakeMedia({ coarse: true });
    TestBed.configureTestingModule({ providers: [provideJuiceResponsive({ pointer: 'fine' })] });
    expect(TestBed.inject(JuiceResponsive).pointer()).toBe('fine');
    expect(html().getAttribute('data-pointer')).toBe('fine');
  });

  it('on the server: desktop and fine, no matchMedia', () => {
    const spy = spyOn(window, 'matchMedia');
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const r = TestBed.inject(JuiceResponsive);
    expect(r.size()).toBe('desktop');
    expect(r.pointer()).toBe('fine');
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('touch and density tokens on a region', () => {
  let region: HTMLElement;
  beforeAll(installTokens);
  beforeEach(() => {
    region = document.createElement('div');
    region.innerHTML = '<div class="probe" style="height: var(--juice-field-height); font-size: var(--juice-field-font-size); width: var(--juice-target-size)"></div>';
    document.body.appendChild(region);
  });
  afterEach(() => region.remove());
  const probe = () => getComputedStyle(region.querySelector('.probe')!);

  it('data-pointer="touch" on any element gives 44px fields, 44px targets and 16px inputs inside it', () => {
    expect(probe().height).toBe('32px');
    region.setAttribute('data-pointer', 'touch');
    expect(probe().height).toBe('44px');
    expect(probe().width).toBe('44px');
    expect(probe().fontSize).toBe('16px');
  });

  it('an app\'s own :root override, loaded after the tokens, still wins with touch sizing on (review of #51)', () => {
    const app = document.createElement('style');
    app.textContent = ':root { --juice-field-height: 36px; }';
    document.head.appendChild(app);
    document.documentElement.setAttribute('data-pointer', 'touch');
    try {
      expect(probe().height).toBe('36px');
    } finally {
      document.documentElement.removeAttribute('data-pointer');
      app.remove();
    }
  });

  it('data-density on a region re-declares the component tokens; touch still wins inside a touch region', () => {
    region.setAttribute('data-density', 'compact');
    expect(probe().height).toBe('28px');
    const outer = document.createElement('div');
    outer.setAttribute('data-pointer', 'touch');
    document.body.appendChild(outer);
    outer.appendChild(region);
    expect(probe().height).toBe('44px');
    outer.remove();
  });
});
