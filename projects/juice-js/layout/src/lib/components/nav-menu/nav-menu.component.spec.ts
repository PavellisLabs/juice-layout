import { Component, NO_ERRORS_SCHEMA, provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { provideTranslateService, TranslatePipe } from '@ngx-translate/core';
import { MenuItem, MenuService, TenantService } from '@juice-js/core';
import { Subject } from 'rxjs';
import { NavMenuComponent } from './nav-menu.component';
import { LayoutService } from '../../layout.service';
import { MenuBadgeComponent } from '../menu-badge/menu-badge.component';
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
      declarations: [NavMenuComponent, MenuBadgeComponent],
      imports: [TranslatePipe, RouterLink, RouterLinkActive],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideTranslateService(),
        { provide: MenuService, useValue: { getMenu: () => menu } },
        { provide: TenantService, useValue: { getTenantIdentifier: () => Promise.resolve('') } },
        { provide: LayoutService, useValue: { settingUrl: () => undefined, isMenuOpen: () => false } },
      ],
      schemas: [NO_ERRORS_SCHEMA],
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
    const active = () => Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('mat-list-item.active'))
      .map(e => e.querySelector('[matListItemTitle]')?.textContent?.trim());
    for (const url of ['/dashboard', '/dashboard/42?tab=2#top', '/go/dashboard']) {
      await router.navigateByUrl(url);
      await fixture.whenStable();
      expect(active()).withContext(url).toEqual(['Dashboard']);
    }
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(active()).withContext('/').toEqual(['Home']);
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

  it('names the collapse button', async () => {
    fixture.componentInstance.isMobile = false;
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('.bottom-menu button')!;
    expect(button.getAttribute('aria-label')).toMatch(/^(Collapse|Expand) menu$/);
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
      expect(!!badge()?.closest('[matListItemTitle]')).withContext(`expanded: ${expanded}`).toBe(expanded);
    }
  });
});
