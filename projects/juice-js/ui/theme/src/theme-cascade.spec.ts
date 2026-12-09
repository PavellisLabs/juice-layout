import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';
import { provideJuiceTheme } from './provide-juice-theme';

/**
 * The cascade contract of the built @juice-js/design-tokens (css/juice.css plus the Material bridge, both loaded as Karma
 * styles by the ui test target), driven by the theme service. Only the probe classes below are defined here.
 */
const PROBES = `
.probe-text { color: var(--juice-color-text); }
.probe-accent { color: var(--juice-color-accent); }
.probe-bridge { color: var(--mat-sys-primary); }
`;

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
};
const LIGHT_TEXT = rgb('#09090b');
const DARK_TEXT = rgb('#fafafa');
// The default palette (pavellis) brings its own neutrals; indigo, teal and violet share the grey ones above.
const DEFAULT_LIGHT_TEXT = rgb('#171a2b');
const DEFAULT_DARK_TEXT = rgb('#f4f6ff');

describe('theme cascade', () => {
  let style: HTMLStyleElement;
  let host: HTMLElement;
  let inner: HTMLElement;
  const root = document.documentElement;

  const colour = (cls: string) => {
    inner.className = cls;
    return getComputedStyle(inner).color;
  };
  const reset = () => {
    for (const a of ['data-theme', 'data-accent', 'data-density', 'data-juice-palette']) root.removeAttribute(a);
    document.body.classList.remove('dark');
    try { localStorage.clear(); } catch { /* ignore */ }
  };

  beforeEach(() => {
    reset();
    style = document.createElement('style');
    style.textContent = PROBES;
    document.head.appendChild(style);
    host = document.createElement('section');
    inner = document.createElement('div');
    host.appendChild(document.createElement('div')).appendChild(inner); // nested, to prove inheritance
    document.body.appendChild(host);
  });
  afterEach(() => {
    style.remove();
    host.remove();
    reset();
  });

  it('is light with nothing set', () => {
    expect(colour('probe-text')).toBe(DEFAULT_LIGHT_TEXT);
  });

  it('body.dark alone darkens a nested element and the bridge', () => {
    const light = colour('probe-bridge');
    document.body.classList.add('dark');
    expect(colour('probe-text')).toBe(DEFAULT_DARK_TEXT);
    expect(colour('probe-bridge')).not.toBe(light);
    expect(colour('probe-bridge')).toBe(rgb('#8781f9'));
  });

  it('[data-theme=dark] alone darkens a nested element and the bridge', () => {
    root.setAttribute('data-theme', 'dark');
    expect(colour('probe-text')).toBe(DEFAULT_DARK_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#8781f9'));
  });

  it('data-accent alone changes the accent, in light and dark', () => {
    root.setAttribute('data-accent', 'teal');
    expect(colour('probe-accent')).toBe(rgb('#13806f'));
    expect(colour('probe-bridge')).toBe(rgb('#13806f'));
    root.setAttribute('data-theme', 'dark');
    expect(colour('probe-accent')).toBe(rgb('#25b9a7'));
    expect(colour('probe-bridge')).toBe(rgb('#25b9a7'));
  });

  it('data-juice-palette alone changes the accent and the bridge', () => {
    root.setAttribute('data-juice-palette', 'violet');
    expect(colour('probe-accent')).toBe(rgb('#7c3aed'));
    expect(colour('probe-bridge')).toBe(rgb('#7c3aed'));
  });

  it('combines body.dark with data-juice-palette and data-accent', () => {
    document.body.classList.add('dark');
    root.setAttribute('data-juice-palette', 'teal');
    expect(colour('probe-text')).toBe(DARK_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#25b9a7'));
    root.setAttribute('data-accent', 'violet');
    root.removeAttribute('data-juice-palette');
    expect(colour('probe-bridge')).toBe(rgb('#a78bfa'));
  });

  it('is driven end to end by ThemeService, including the legacy mirrors', () => {
    spyOn(window, 'matchMedia').and.returnValue({ matches: false, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList);
    TestBed.configureTestingModule({ providers: [provideJuiceTheme()] });
    const t = TestBed.inject(ThemeService);
    expect(colour('probe-text')).toBe(DEFAULT_LIGHT_TEXT);
    t.setMode('dark');
    t.setAccent('teal');
    expect(colour('probe-text')).toBe(DARK_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#25b9a7'));
    t.setMode('light');
    expect(colour('probe-text')).toBe(LIGHT_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#13806f'));
  });
});
