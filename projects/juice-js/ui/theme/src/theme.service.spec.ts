import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { ThemeService } from './theme.service';
import { provideJuiceTheme } from './provide-juice-theme';
import { JuiceThemeOptions } from './theme.types';

const KEY = 'juice.theme';
const html = () => document.documentElement;

function clean() {
  try { localStorage.clear(); } catch { /* ignore */ }
  for (const a of ['data-theme', 'data-accent', 'data-density', 'data-juice-palette']) html().removeAttribute(a);
  document.body.classList.remove('dark');
}

function create(options?: JuiceThemeOptions): ThemeService {
  TestBed.configureTestingModule({ providers: [provideJuiceTheme(options)] });
  return TestBed.inject(ThemeService);
}

/** A matchMedia double whose `change` can be fired by the test. */
function fakeMedia(initial: boolean) {
  let listener: ((e: MediaQueryListEvent) => void) | null = null;
  const mql = {
    matches: initial,
    addEventListener: (_: string, l: (e: MediaQueryListEvent) => void) => { listener = l; },
    removeEventListener: () => { listener = null; },
  };
  spyOn(window, 'matchMedia').and.returnValue(mql as unknown as MediaQueryList);
  return { fire: (matches: boolean) => listener?.({ matches } as MediaQueryListEvent) };
}

describe('ThemeService', () => {
  beforeEach(clean);
  afterEach(clean);

  it('fresh load without storage gives system + pavellis + default and writes nothing', () => {
    fakeMedia(false);
    const t = create();
    expect(t.mode()).toBe('system');
    expect(t.accent()).toBe('pavellis');
    expect(t.density()).toBe('default');
    expect(html().getAttribute('data-theme')).toBe('light');
    expect(html().getAttribute('data-accent')).toBe('pavellis');
    expect(html().getAttribute('data-density')).toBe('default');
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('migrates legacy IS_DARK_MODE and JUICE_PALETTE once', () => {
    fakeMedia(false);
    localStorage.setItem('IS_DARK_MODE', 'true');
    localStorage.setItem('JUICE_PALETTE', 'teal');
    const t = create();
    expect(t.mode()).toBe('dark');
    expect(t.accent()).toBe('teal');
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ v: 1, mode: 'dark', accent: 'teal', density: 'default' });
    expect(document.body.classList.contains('dark')).toBeTrue();
    expect(html().getAttribute('data-juice-palette')).toBe('teal');
  });

  it('reads the 2.x JSON-string legacy mode values', () => {
    fakeMedia(false);
    localStorage.setItem('IS_DARK_MODE', '"light"');
    expect(create().mode()).toBe('light');
  });

  it('does not migrate again once the new record exists', () => {
    fakeMedia(false);
    localStorage.setItem(KEY, JSON.stringify({ v: 1, mode: 'light', accent: 'violet', density: 'compact' }));
    localStorage.setItem('IS_DARK_MODE', 'true');
    localStorage.setItem('JUICE_PALETTE', 'teal');
    const t = create();
    expect([t.mode(), t.accent(), t.density()]).toEqual(['light', 'violet', 'compact']);
  });

  it('ignores legacy keys with legacy:false and writes no mirrors', () => {
    fakeMedia(false);
    localStorage.setItem('IS_DARK_MODE', 'true');
    const t = create({ legacy: false });
    expect(t.mode()).toBe('system');
    t.setMode('dark');
    t.setAccent('teal');
    expect(document.body.classList.contains('dark')).toBeFalse();
    expect(html().hasAttribute('data-juice-palette')).toBeFalse();
    expect(html().getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('JUICE_PALETTE')).toBeNull();
    expect(localStorage.getItem('IS_DARK_MODE')).toBe('true'); // untouched
  });

  it('sets and clears the legacy mirrors and writes the legacy keys', () => {
    fakeMedia(false);
    const t = create();
    t.setMode('dark');
    t.setAccent('violet');
    expect(document.body.classList.contains('dark')).toBeTrue();
    expect(html().getAttribute('data-juice-palette')).toBe('violet');
    expect(localStorage.getItem('JUICE_PALETTE')).toBe('violet');
    expect(JSON.parse(localStorage.getItem('IS_DARK_MODE')!)).toBe('dark');
    t.setMode('light');
    expect(document.body.classList.contains('dark')).toBeFalse();
    t.setMode('system');
    expect(JSON.parse(localStorage.getItem('IS_DARK_MODE')!)).toBe('auto');
  });

  const hostile: [string, string][] = [
    ['corrupt JSON', '{not json'],
    ['version 2', JSON.stringify({ v: 2, mode: 'dark', accent: 'teal', density: 'compact' })],
    ['removed accent', JSON.stringify({ v: 1, mode: 'dark', accent: 'pink', density: 'default' })],
    ['script accent', JSON.stringify({ v: 1, mode: 'dark', accent: '<script>', density: 'default' })],
    ['10k accent', JSON.stringify({ v: 1, mode: 'dark', accent: 'x'.repeat(10_000), density: 'default' })],
    ['10k raw value', 'x'.repeat(10_000)],
    ['array', '[1]'],
    ['null', 'null'],
  ];
  for (const [name, raw] of hostile) {
    it(`falls back to defaults for ${name} and never reaches an attribute`, () => {
      fakeMedia(false);
      localStorage.setItem(KEY, raw);
      const t = create();
      expect(t.accent()).toBe('pavellis');
      expect(html().getAttribute('data-accent')).toBe('pavellis');
      expect(html().getAttribute('data-juice-palette')).toBe('pavellis');
      if (name !== 'removed accent' && name !== 'script accent' && name !== '10k accent') expect(t.mode()).toBe('system');
      for (const a of ['data-theme', 'data-accent', 'data-density', 'data-juice-palette']) {
        expect(html().getAttribute(a)).toMatch(/^[a-z]{4,12}$/);
      }
    });
  }

  it('rejects hostile legacy values', () => {
    fakeMedia(false);
    localStorage.setItem('JUICE_PALETTE', '"><script>');
    localStorage.setItem('IS_DARK_MODE', 'x'.repeat(10_000));
    const t = create();
    expect(t.accent()).toBe('pavellis');
    expect(t.mode()).toBe('system');
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('keeps working in memory when localStorage throws on get and set', () => {
    fakeMedia(false);
    spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
    spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
    const t = create();
    expect(t.mode()).toBe('system');
    t.setMode('dark');
    t.setAccent('teal');
    t.setDensity('compact');
    expect(t.resolved()).toBe('dark');
    expect(html().getAttribute('data-theme')).toBe('dark');
    expect(html().getAttribute('data-accent')).toBe('teal');
    expect(html().getAttribute('data-density')).toBe('compact');
  });

  it('keeps working when the localStorage getter itself throws', () => {
    fakeMedia(false);
    spyOnProperty(window, 'localStorage', 'get').and.throwError('SecurityError');
    const t = create();
    t.setMode('dark');
    expect(html().getAttribute('data-theme')).toBe('dark');
  });

  it('follows matchMedia in system mode', () => {
    const media = fakeMedia(false);
    const t = create();
    expect(t.resolved()).toBe('light');
    media.fire(true);
    expect(t.resolved()).toBe('dark');
    expect(html().getAttribute('data-theme')).toBe('dark');
    expect(document.body.classList.contains('dark')).toBeTrue();
    media.fire(false);
    expect(html().getAttribute('data-theme')).toBe('light');
  });

  it('ignores matchMedia in an explicit mode', () => {
    const media = fakeMedia(false);
    const t = create();
    t.setMode('light');
    media.fire(true);
    expect(t.resolved()).toBe('light');
    expect(html().getAttribute('data-theme')).toBe('light');
    t.setMode('system');
    expect(t.resolved()).toBe('dark'); // system now reflects the latest media state
  });

  it('applies a storage event from another tab without writing back', () => {
    fakeMedia(false);
    const t = create();
    const set = spyOn(Storage.prototype, 'setItem').and.callThrough();
    window.dispatchEvent(new StorageEvent('storage', {
      key: KEY, newValue: JSON.stringify({ v: 1, mode: 'dark', accent: 'teal', density: 'comfortable' }),
    }));
    expect([t.mode(), t.accent(), t.density()]).toEqual(['dark', 'teal', 'comfortable']);
    expect(html().getAttribute('data-theme')).toBe('dark');
    expect(set).not.toHaveBeenCalled();
  });

  it('validates storage event payloads and ignores other keys', () => {
    fakeMedia(false);
    const t = create();
    t.setMode('dark');
    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated', newValue: JSON.stringify({ v: 1, mode: 'light', accent: 'teal', density: 'default' }) }));
    expect(t.mode()).toBe('dark');
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: '{"v":1,"mode":"dark","accent":"<script>","density":"default"}' }));
    expect(t.accent()).toBe('pavellis');
    expect(html().getAttribute('data-accent')).toBe('pavellis');
  });

  it('applies legacy-key storage events from a 2.x writer', () => {
    fakeMedia(false);
    const t = create();
    window.dispatchEvent(new StorageEvent('storage', { key: 'JUICE_PALETTE', newValue: 'violet' }));
    expect(t.accent()).toBe('violet');
    window.dispatchEvent(new StorageEvent('storage', { key: 'IS_DARK_MODE', newValue: '"dark"' }));
    expect(t.mode()).toBe('dark');
  });

  it('rejects unknown values from setters', () => {
    fakeMedia(false);
    const t = create();
    t.setAccent('<script>');
    t.setMode('purple' as never);
    t.setDensity('huge' as never);
    expect([t.mode(), t.accent(), t.density()]).toEqual(['system', 'pavellis', 'default']);
  });

  it('toggle flips the resolved scheme to an explicit mode', () => {
    fakeMedia(true);
    const t = create();
    expect(t.resolved()).toBe('dark');
    t.toggle();
    expect(t.mode()).toBe('light');
    t.toggle();
    expect(t.mode()).toBe('dark');
  });

  it('honours custom options and accents', () => {
    fakeMedia(false);
    const t = create({
      defaultMode: 'dark', defaultAccent: 'ember', defaultDensity: 'compact', storageKey: 'my.theme',
      accents: [{ id: 'ember', name: 'Ember', color: '#f00' }],
    });
    expect([t.mode(), t.accent(), t.density()]).toEqual(['dark', 'ember', 'compact']);
    t.setAccent('teal');
    expect(t.accent()).toBe('ember');
    t.setMode('light');
    expect(localStorage.getItem('my.theme')).toContain('"light"');
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it('does nothing on the server: no document access', () => {
    const touched: string[] = [];
    const trap = new Proxy({}, { get: (_, p) => {
      // Only the document API counts; the injector probes lifecycle names such as `constructor` and `ngOnDestroy`.
      if (!['defaultView', 'documentElement', 'body', 'head', 'createElement', 'cookie', 'querySelector', 'getElementById'].includes(String(p))) return undefined;
      touched.push(String(p));
      throw new Error('document accessed: ' + String(p));
    },
  });
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'server' }, { provide: DOCUMENT, useValue: trap }, provideJuiceTheme()],
    });
    const t = TestBed.inject(ThemeService);
    t.setMode('dark');
    t.setAccent('teal');
    t.toggle();
    expect(touched).toEqual([]);
    expect(t.accent()).toBe('teal');
  });
});
