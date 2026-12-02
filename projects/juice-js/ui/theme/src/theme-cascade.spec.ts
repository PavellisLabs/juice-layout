import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';
import { provideJuiceTheme } from './provide-juice-theme';

/**
 * The cascade contract of `@juice-js/design-tokens` css/juice.css and the Material bridge, reduced to the parts the
 * theme service drives: colours are light-dark() pairs fed by the accent ramp, and the bridge is re-declared on every
 * scope the service sets (:root, [data-juice-palette], [data-theme], body.dark). This is a fixture, not the built
 * tokens CSS: slice B's output is not in this branch and Karma here has no `styles` entry for it.
 * TODO(M1 wave 3): load dist/juice-js/design-tokens/css/juice.css instead once it is a Karma style.
 */
const TOKENS = `
:root { color-scheme: light; }
[data-theme=dark], body.dark { color-scheme: dark; }
:root { --juice-ref-accent-600: #4f46e5; --juice-ref-accent-400: #818cf8; }
:root, [data-juice-palette], [data-theme], body.dark {
  --juice-color-text: light-dark(#111111, #eeeeee);
  --juice-color-accent: light-dark(var(--juice-ref-accent-600), var(--juice-ref-accent-400));
  --mat-sys-primary: var(--juice-color-accent);
  --mat-sys-on-surface: var(--juice-color-text);
}
:root[data-accent=teal], :root[data-juice-palette=teal] { --juice-ref-accent-600: #0f766e; --juice-ref-accent-400: #25b9a7; }
:root[data-accent=violet], :root[data-juice-palette=violet] { --juice-ref-accent-600: #6d28d9; --juice-ref-accent-400: #a78bfa; }
:root[data-accent=indigo], :root[data-juice-palette=indigo] { --juice-ref-accent-600: #4f46e5; --juice-ref-accent-400: #818cf8; }
.probe-text { color: var(--juice-color-text); }
.probe-accent { color: var(--juice-color-accent); }
.probe-bridge { color: var(--mat-sys-primary); }
`;

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${n >> 16}, ${(n >> 8) & 255}, ${n & 255})`;
};
const LIGHT_TEXT = rgb('#111111');
const DARK_TEXT = rgb('#eeeeee');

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
    style.textContent = TOKENS;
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
    expect(colour('probe-text')).toBe(LIGHT_TEXT);
  });

  it('body.dark alone darkens a nested element and the bridge', () => {
    const light = colour('probe-bridge');
    document.body.classList.add('dark');
    expect(colour('probe-text')).toBe(DARK_TEXT);
    expect(colour('probe-bridge')).not.toBe(light);
    expect(colour('probe-bridge')).toBe(rgb('#818cf8'));
  });

  it('[data-theme=dark] alone darkens a nested element and the bridge', () => {
    root.setAttribute('data-theme', 'dark');
    expect(colour('probe-text')).toBe(DARK_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#818cf8'));
  });

  it('data-accent alone changes the accent, in light and dark', () => {
    root.setAttribute('data-accent', 'teal');
    expect(colour('probe-accent')).toBe(rgb('#0f766e'));
    expect(colour('probe-bridge')).toBe(rgb('#0f766e'));
    root.setAttribute('data-theme', 'dark');
    expect(colour('probe-accent')).toBe(rgb('#25b9a7'));
    expect(colour('probe-bridge')).toBe(rgb('#25b9a7'));
  });

  it('data-juice-palette alone changes the accent and the bridge', () => {
    root.setAttribute('data-juice-palette', 'violet');
    expect(colour('probe-accent')).toBe(rgb('#6d28d9'));
    expect(colour('probe-bridge')).toBe(rgb('#6d28d9'));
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
    expect(colour('probe-text')).toBe(LIGHT_TEXT);
    t.setMode('dark');
    t.setAccent('teal');
    expect(colour('probe-text')).toBe(DARK_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#25b9a7'));
    t.setMode('light');
    expect(colour('probe-text')).toBe(LIGHT_TEXT);
    expect(colour('probe-bridge')).toBe(rgb('#0f766e'));
  });
});
