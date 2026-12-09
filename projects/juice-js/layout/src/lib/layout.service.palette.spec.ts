import { TestBed } from '@angular/core/testing';
import { JUICE_THEME_OPTIONS, ThemeService } from '@juice-js/ui/theme';

import { LayoutService } from './layout.service';
import { LayoutConfig, ThemeMode } from './layout.config';
import { layoutThemeOptions } from './layout.module';
import { resetTheme } from './testing.spec';

describe('LayoutService palettes (delegating to ThemeService)', () => {
  const create = (config: Partial<LayoutConfig> = {}) => {
    const layout = new LayoutConfig({ brand: 'x', ...config });
    TestBed.configureTestingModule({ providers: [
      { provide: LayoutConfig, useValue: layout },
      { provide: JUICE_THEME_OPTIONS, useValue: layoutThemeOptions(layout) },
    ] });
    return TestBed.inject(LayoutService);
  };
  const root = document.documentElement;

  beforeEach(resetTheme);
  afterEach(resetTheme);

  it('starts on pavellis, the default accent, and writes it on <html>', () => {
    const service = create();
    expect(service.palette()).toBe('pavellis');
    expect(root.getAttribute('data-accent')).toBe('pavellis');
    expect(root.getAttribute('data-juice-palette')).toBe('pavellis');
  });

  it('applies the configured default', () => {
    create({ defaultPalette: 'teal' });
    expect(root.getAttribute('data-accent')).toBe('teal');
  });

  it('setPalette and ThemeService agree, both ways', () => {
    const service = create();
    const theme = TestBed.inject(ThemeService);
    service.setPalette('teal');
    expect(theme.accent()).toBe('teal');
    expect(service.palette()).toBe('teal');
    expect(root.getAttribute('data-accent')).toBe('teal');
    expect(root.getAttribute('data-juice-palette')).toBe('teal');
    expect(localStorage.getItem(LayoutService.PALETTE)).toBe('teal');

    theme.setAccent('violet');
    expect(service.palette()).toBe('violet');
  });

  it('remembers the choice: the next start applies it over the default', () => {
    create({ defaultPalette: 'teal' }).setPalette('indigo');
    TestBed.resetTestingModule();
    root.removeAttribute('data-accent');
    create({ defaultPalette: 'teal' });
    expect(root.getAttribute('data-accent')).toBe('indigo');
  });

  it('null goes back to the default', () => {
    const service = create({ defaultPalette: 'teal' });
    service.setPalette('violet');
    service.setPalette(null);
    expect(service.palette()).toBe('teal');
  });

  it('ignores a palette the app does not offer, also a stored one', () => {
    localStorage.setItem(LayoutService.PALETTE, 'removed');
    const service = create({ defaultPalette: 'teal' });
    expect(root.getAttribute('data-accent')).toBe('teal');
    service.setPalette('<script>');
    expect(service.palette()).toBe('teal');
    expect(root.getAttribute('data-accent')).toBe('teal');
  });

  it('offers the built-in palettes (pavellis first) when the config has none', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LayoutConfig, useValue: { brand: 'x' } }] });
    expect(TestBed.inject(LayoutService).palettes().map(p => p.id)).toEqual(['pavellis', 'indigo', 'teal', 'violet']);
  });

  it('the dark mode API drives ThemeService: Auto, Light, Dark in turn', () => {
    const service = create();
    const theme = TestBed.inject(ThemeService);
    expect(service.getThemeMode()).toBe(ThemeMode.Auto);
    service.toggleDarkMode();
    expect(theme.mode()).toBe('light');
    service.toggleDarkMode();
    expect(theme.mode()).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(document.body.classList).toContain('dark');
    expect(service.getThemeMode()).toBe(ThemeMode.Dark);
    service.toggleDarkMode();
    expect(theme.mode()).toBe('system');
  });
});

/**
 * Two apps on one origin: a 2.x app (layout 2.4) writes only the legacy keys, a 3.x app reads them. After the 3.x app has its
 * own record (`juice.theme`), the 2.x app's later choice must still win when the 3.x app loads again.
 */
describe('LayoutService and a 2.x app on the same origin', () => {
  /** What layout 2.4's LayoutService writes. */
  const legacyWriter = {
    setPalette: (id: string) => localStorage.setItem('JUICE_PALETTE', id),
    setMode: (mode: 'light' | 'dark' | 'auto') => localStorage.setItem('IS_DARK_MODE', JSON.stringify(mode)),
  };
  /** What layout 2.4's LayoutService reads. */
  const legacyReader = {
    palette: () => localStorage.getItem('JUICE_PALETTE'),
    mode: () => JSON.parse(localStorage.getItem('IS_DARK_MODE') ?? '"auto"'),
  };
  const start = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LayoutConfig, useValue: new LayoutConfig({ brand: 'x' }) }] });
    return TestBed.inject(LayoutService);
  };

  beforeEach(resetTheme);
  afterEach(resetTheme);

  it('the 3.x app shows what the 2.x app chose, also after it stored its own record', () => {
    const v3 = start();
    v3.setPalette('violet');
    v3.setThemeMode(ThemeMode.Light);
    expect(localStorage.getItem('juice.theme')).toContain('violet');

    legacyWriter.setPalette('teal');
    legacyWriter.setMode('dark');

    const again = start();
    expect(again.palette()).toBe('teal');
    expect(again.getThemeMode()).toBe(ThemeMode.Dark);
    expect(document.documentElement.getAttribute('data-accent')).toBe('teal');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('the 2.x app reads what the 3.x app chose', () => {
    const v3 = start();
    v3.setPalette('teal');
    v3.setThemeMode(ThemeMode.Dark);
    expect(legacyReader.palette()).toBe('teal');
    expect(legacyReader.mode()).toBe('dark');
    v3.setThemeMode(ThemeMode.Auto);
    expect(legacyReader.mode()).toBe('auto');
  });

  it('ignores legacy values off the allow-lists', () => {
    localStorage.setItem('JUICE_PALETTE', '<script>');
    localStorage.setItem('IS_DARK_MODE', '"purple"');
    const v3 = start();
    expect(v3.palette()).toBe('pavellis');
    expect(v3.getThemeMode()).toBe(ThemeMode.Auto);
    expect(document.documentElement.getAttribute('data-accent')).toBe('pavellis');
  });
});
