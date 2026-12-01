import { TestBed } from '@angular/core/testing';

import { LayoutService } from './layout.service';
import { LayoutConfig, ThemeMode } from './layout.config';

describe('LayoutService', () => {
  let service: LayoutService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers:[
        {
          provide: LayoutConfig,
          useValue: {
            layoutApi: 'http://localhost:3000/layout',
            submitMissing: true
          }
        }
      ]
    });
    service = TestBed.inject(LayoutService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('offers the main landmark unless the app opts out', () => {
    expect(service.mainLandmark()).toBeTrue();
    (service as unknown as { _options: LayoutConfig })._options = new LayoutConfig({ brand: 'x', mainLandmark: false });
    expect(service.mainLandmark()).toBeFalse();
  });

  describe('getThemeMode', () => {
    afterEach(() => localStorage.removeItem(LayoutService.DARK_MODE));

    it('reads the stored JSON value', () => {
      localStorage.setItem(LayoutService.DARK_MODE, JSON.stringify(ThemeMode.Dark));
      expect(service.getThemeMode()).toBe(ThemeMode.Dark);
    });

    it('does not throw on a value that is not JSON (dark): takes it when it names a mode', () => {
      localStorage.setItem(LayoutService.DARK_MODE, 'dark');
      expect(() => service.getThemeMode()).not.toThrow();
      expect(service.getThemeMode()).toBe(ThemeMode.Dark);
    });

    it('falls back to the default on a value that is no mode at all', () => {
      const fallback = ThemeMode.Auto;
      for (const junk of ['{oops', '"purple"', '42']) {
        localStorage.setItem(LayoutService.DARK_MODE, junk);
        expect(service.getThemeMode()).withContext(junk).toBe(fallback);
      }
    });
  });
});
