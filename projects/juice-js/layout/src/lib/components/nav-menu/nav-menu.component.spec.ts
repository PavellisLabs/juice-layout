import { Component, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { MenuItem, MenuService, TenantService } from '@juice-js/core';
import { Subject } from 'rxjs';
import { NavMenuComponent } from './nav-menu.component';
import { LayoutService } from '../../layout.service';
import { MenuBadgeService } from '../../services/menu-badge.service';

@Component({ template: '', standalone: true })
class BlankPage {}

/**
 * Zoneless (the Angular 22 default): nothing re-renders a component after an async callback unless it marks
 * itself for check. The menu arrives after the first render — it used to show only on the next mouse event.
 */
describe('NavMenuComponent (zoneless)', () => {
  let fixture: ComponentFixture<NavMenuComponent>;
  let menu: Subject<MenuItem[]>;

  beforeEach(() => {
    menu = new Subject<MenuItem[]>();
    TestBed.configureTestingModule({
      imports: [NavMenuComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        { provide: MenuService, useValue: { getMenu: () => menu } },
        { provide: TenantService, useValue: { getTenantIdentifier: () => Promise.resolve('') } },
        { provide: LayoutService, useValue: { settingUrl: () => undefined, isMenuOpen: () => false } },
      ],
    });
    fixture = TestBed.createComponent(NavMenuComponent);
    fixture.autoDetectChanges();
  });

  it('renders menu items that arrive after the first render, without a DOM event', async () => {
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Dashboard');

    menu.next([new MenuItem({ id: 'd', label: 'Dashboard', routerLink: '/dashboard', icon: 'home', order: 1, children: [] })]);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Dashboard');
  });

  it('marks the current page on a page under it, with a query string, and after a redirect, but not on others', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      { path: 'dashboard', component: BlankPage },
      { path: 'dashboard/:id', component: BlankPage },
      { path: 'inbox', component: BlankPage },
      { path: 'go/:page', redirectTo: 'dashboard/7' },
      { path: '', component: BlankPage },
    ]);
    menu.next([
      new MenuItem({ id: 'home', label: 'Home', routerLink: '/', icon: 'home', order: 0, children: [] }),
      new MenuItem({ id: 'd', label: 'Dashboard', routerLink: '/dashboard', icon: 'home', order: 1, children: [] }),
      new MenuItem({ id: 'i', label: 'Inbox', routerLink: '/inbox', icon: 'inbox', order: 2, children: [] }),
    ]);
    await fixture.whenStable();
    const active = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a.juice-nav__item.active'))
      .map(e => e.querySelector('.juice-nav__label')?.textContent?.trim());
    for (const url of ['/dashboard', '/dashboard/42?tab=2#top', '/go/dashboard']) {
      await router.navigateByUrl(url);
      await fixture.whenStable();
      expect(active()).withContext(url).toEqual(['Dashboard']);
    }
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(active()).withContext('/').toEqual(['Home']);
  });

  it('marks an entry whose link redirects elsewhere on the page it leads to (activePaths), and on the pages under it', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      { path: 'n/tenants/:t/routes', component: BlankPage },
      { path: 'n/tenants/:t/routes/:id', component: BlankPage },
      { path: 'n/tenants/:t/mutes', component: BlankPage },
      { path: 'n/go/routes', redirectTo: 'n/tenants/7/routes' },
    ]);
    menu.next([
      new MenuItem({ id: 'routes', label: 'Routes', routerLink: '/n/go/routes', icon: 'alt_route', order: 1, children: [],
        activePaths: ['/n/tenants/*/routes'] }),
      new MenuItem({ id: 'mutes', label: 'Mutes', routerLink: '/n/go/mutes', icon: 'pause', order: 2, children: [],
        activePaths: ['/n/tenants/*/mutes'] }),
    ]);
    await fixture.whenStable();
    const active = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a.juice-nav__item.active'))
      .map(e => e.querySelector('.juice-nav__label')?.textContent?.trim());
    for (const [url, marked] of [['/n/go/routes', 'Routes'], ['/n/tenants/9/routes/ops', 'Routes'], ['/n/tenants/9/mutes', 'Mutes']]) {
      await router.navigateByUrl(url);
      await fixture.whenStable();
      expect(active()).withContext(url).toEqual([marked]);
    }
  });

  it('marks only the most specific entry: a standalone page and a group page under it', async () => {
    const router = TestBed.inject(Router);
    router.resetConfig([
      { path: 'alerts', component: BlankPage },
      { path: 'alerts/:id', component: BlankPage },
      { path: 'alerts/rules', component: BlankPage },
      { path: 'alerts/rules/:id', component: BlankPage },
    ]);
    menu.next([
      new MenuItem({ id: 'alerts', label: 'Alerts', routerLink: '/alerts', icon: 'bell', order: 1, children: [] }),
      new MenuItem({ id: 'configure', label: 'Configure', icon: 'tune', routerLink: '', order: 2, replaceChildRouterLink: false,
        children: [{ id: 'rules', label: 'Rules', icon: 'rule', routerLink: '/alerts/rules' }] }),
    ]);
    await fixture.whenStable();
    const nav = fixture.componentInstance;
    const alerts = nav.menuItems.find(i => i.id === 'alerts')!;
    const rules = nav.menuItems.find(i => i.id === 'configure')!.menuChildren()[0];
    const marked = () => [alerts, rules].filter(i => nav.isCurrent(i)).map(i => i.id);
    await router.navigateByUrl('/alerts/rules?x=1');
    expect(marked()).toEqual(['rules']);
    await router.navigateByUrl('/alerts/rules/5');
    expect(marked()).toEqual(['rules']);
    await router.navigateByUrl('/alerts/42');
    expect(marked()).toEqual(['alerts']);
    await router.navigateByUrl('/alerts');
    expect(marked()).toEqual(['alerts']);
  });

  it('folded, keeps each entry\'s name for a screen reader and as a tooltip', async () => {
    menu.next([new MenuItem({ id: 'inbox', label: 'Inbox', routerLink: '/inbox', icon: 'inbox', order: 1, children: [] })]);
    fixture.componentInstance.isExpanded = false;
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('a.juice-nav__item')!;
    expect(link.textContent?.trim()).toBe('Inbox');
    expect(link.querySelector('.juice-nav__label')!.classList).toContain('juice-sr-only');
    // The tooltip (not a native title: it shows on keyboard focus too) is the visible name beside the rail.
    expect(link.getAttribute('title')).toBeNull();
    link.dispatchEvent(new MouseEvent('mouseenter'));
    expect(document.querySelector('.juice-rail-tip')?.textContent?.trim()).toBe('Inbox');
    expect(document.querySelector('.juice-rail-tip')!.getAttribute('aria-hidden')).toBe('true');
    link.dispatchEvent(new MouseEvent('mouseleave'));
    expect(document.querySelector('.juice-rail-tip')).toBeNull();
  });

  it('is a navigation landmark named Menu', async () => {
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('nav')!.getAttribute('aria-label')).toBe('Menu');
  });

  it('draws a count set for an entry, and follows it without a DOM event', async () => {
    menu.next([new MenuItem({ id: 'inbox', label: 'Inbox', routerLink: '/inbox', icon: 'inbox', order: 1, children: [] })]);
    await fixture.whenStable();
    const badge = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('juice-menu-badge[data-menu-id=inbox]');
    expect(badge()?.hidden).toBeTrue();

    TestBed.inject(MenuBadgeService).set('inbox', { count: 120, hint: '120 unread' });
    await fixture.whenStable();
    expect(badge()?.textContent?.trim()).toBe('99+');
    expect(badge()?.getAttribute('aria-label')).toBe('120 unread');
  });

  it('puts the count beside the label while unfolded, and on the icon (not in the clipped label) while folded', async () => {
    menu.next([new MenuItem({ id: 'inbox', label: 'Inbox', routerLink: '/inbox', icon: 'inbox', order: 1, children: [] })]);
    TestBed.inject(MenuBadgeService).set('inbox', 4);
    const badge = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('juice-menu-badge[data-menu-id=inbox]');
    for (const expanded of [true, false]) {
      fixture.componentInstance.isExpanded = expanded;
      fixture.changeDetectorRef.markForCheck();
      await fixture.whenStable();
      expect(badge()?.classList.contains('folded')).withContext(`expanded: ${expanded}`).toBe(!expanded);
      expect(!!badge()?.closest('.juice-nav__label')).withContext(`expanded: ${expanded}`).toBe(expanded);
    }
  });
});
