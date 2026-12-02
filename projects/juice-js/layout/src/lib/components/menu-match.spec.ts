import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { mostSpecificLink, patternMatch } from './menu-match';

describe('menu-match', () => {
  describe('patternMatch', () => {
    it('matches the pattern and the pages under it, a * segment being any one segment', () => {
      expect(patternMatch('/n/tenants/7/routes', '/n/tenants/*/routes')).toBeGreaterThan(0);
      expect(patternMatch('/n/tenants/7/routes/ops', '/n/tenants/*/routes')).toBeGreaterThan(0);
      expect(patternMatch('/n/tenants/7/mutes', '/n/tenants/*/routes')).toBe(-1);
      expect(patternMatch('/n/tenants/7', '/n/tenants/*/routes')).toBe(-1);
      expect(patternMatch('/n/tenants/7/routesx', '/n/tenants/*/routes')).toBe(-1);
    });

    it('never matches with no segment (it would match every page)', () => {
      expect(patternMatch('/anything', '/')).toBe(-1);
      expect(patternMatch('/anything', '')).toBe(-1);
    });
  });

  describe('mostSpecificLink', () => {
    async function at(url: string): Promise<Router> {
      TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
      const router = TestBed.inject(Router);
      await router.navigateByUrl(url);
      return router;
    }

    it('marks an entry on its other paths, by its own link', async () => {
      const router = await at('/n/tenants/7/routes/ops');
      expect(mostSpecificLink(router, [
        { link: '/n/go/routes', activePaths: ['/n/tenants/*/routes'] },
        { link: '/n/go/mutes', activePaths: ['/n/tenants/*/mutes'] },
      ])).toBe('/n/go/routes');
    });

    it('lets the longest match win, own link or other path', async () => {
      const router = await at('/n/tenants/7/routes');
      expect(mostSpecificLink(router, [
        { link: '/n' },
        { link: '/n/go/routes', activePaths: ['/n/tenants/*/routes'] },
      ])).toBe('/n/go/routes');
      expect(mostSpecificLink(router, [
        { link: '/n/tenants/7/routes' },
        { link: '/n/go/home', activePaths: ['/n/tenants/*'] },
      ])).toBe('/n/tenants/7/routes');
    });
  });
});
