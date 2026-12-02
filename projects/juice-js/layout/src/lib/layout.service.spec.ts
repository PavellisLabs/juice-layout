import { TestBed } from '@angular/core/testing';

import { LayoutService } from './layout.service';
import { LayoutConfig, ThemeMode } from './layout.config';
import { resetTheme } from './testing.spec';

describe('LayoutService', () => {
  let service: LayoutService;

  const create = (config: Partial<LayoutConfig> | object = { brand: 'x' }) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LayoutConfig, useValue: config }] });
    return TestBed.inject(LayoutService);
  };

  beforeEach(() => {
    resetTheme();
    service = create({ layoutApi: 'http://localhost:3000/layout', submitMissing: true });
  });
  afterEach(resetTheme);

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('offers the main landmark unless the app opts out', () => {
    expect(service.mainLandmark()).toBeTrue();
    expect(create(new LayoutConfig({ brand: 'x', mainLandmark: false })).mainLandmark()).toBeFalse();
  });

  describe('getThemeMode', () => {
    it('reads the stored JSON value (2.x key)', () => {
      localStorage.setItem(LayoutService.DARK_MODE, JSON.stringify(ThemeMode.Dark));
      expect(create().getThemeMode()).toBe(ThemeMode.Dark);
    });

    it('does not throw on a value that is not JSON (dark): takes it when it names a mode', () => {
      localStorage.setItem(LayoutService.DARK_MODE, 'dark');
      expect(() => create()).not.toThrow();
      expect(create().getThemeMode()).toBe(ThemeMode.Dark);
    });

    it('falls back to the default on a value that is no mode at all', () => {
      for (const junk of ['{oops', '"purple"', '42']) {
        resetTheme();
        localStorage.setItem(LayoutService.DARK_MODE, junk);
        expect(create().getThemeMode()).withContext(junk).toBe(ThemeMode.Auto);
      }
    });
  });

  describe('menu open state (IS_MENU_OPEN)', () => {
    it('reads the 2.x key', () => {
      localStorage.setItem(LayoutService.MENU_OPEN, 'true');
      expect(create().isMenuOpen()).toBeTrue();
      localStorage.setItem(LayoutService.MENU_OPEN, 'false');
      expect(create(new LayoutConfig({ brand: 'x', defaultMenuOpen: true })).isMenuOpen()).toBeFalse();
    });

    it('takes the default for a value that is not a boolean', () => {
      for (const junk of ['{oops', '"yes"', '1', 'x'.repeat(10_000)]) {
        localStorage.setItem(LayoutService.MENU_OPEN, junk);
        expect(create(new LayoutConfig({ brand: 'x', defaultMenuOpen: true })).isMenuOpen()).withContext(junk.slice(0, 10)).toBeTrue();
      }
    });

    it('remembers a toggle, and the signal follows', () => {
      const s = create();
      expect(s.menuOpen()).toBeFalse();
      s.toggleMenu();
      expect(s.menuOpen()).toBeTrue();
      expect(localStorage.getItem(LayoutService.MENU_OPEN)).toBe('true');
    });

    it('keeps working in memory when storage throws', () => {
      const get = spyOn(Storage.prototype, 'getItem').and.throwError('blocked');
      const set = spyOn(Storage.prototype, 'setItem').and.throwError('blocked');
      const s = create();
      s.toggleMenu();
      expect(s.isMenuOpen()).toBeTrue();
      get.and.callThrough();
      set.and.callThrough();
    });
  });
});
