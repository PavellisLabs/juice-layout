import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { By } from '@angular/platform-browser';
import { Router, RouterLink, RouterModule, provideRouter } from '@angular/router';

import { ExpandableMenuComponent } from './expandable-menu.component';
import { MenuItem } from '@juice-js/core';
import { MenuActiveLink } from '../menu-match';
import { MenuBadgeService } from '../../services/menu-badge.service';

/** The group's open state, as 2.x's expansion panel exposed it. */
function panelOf(fixture: ComponentFixture<ExpandableMenuComponent>) {
  const c = fixture.componentInstance;
  return {
    get expanded() { return c.expanded(); },
    open: () => c.setExpanded(true),
    close: () => c.setExpanded(false),
    opened: c.opened,
  };
}

@Component({ template: '', standalone: true })
class BlankPage {}

/** A group the way an app builds one, its pages' links kept as they are. */
function group(routerLink: string, children: { id: string, routerLink: string, inMenu?: boolean }[]): MenuItem {
  return new MenuItem({
    id: 'configure', label: 'Configure', icon: 'tune', routerLink, replaceChildRouterLink: false,
    children: children.map(c => ({ ...c, label: c.id, icon: 'rule' })),
  });
}

describe('ExpandableMenuComponent', () => {
  let component: ExpandableMenuComponent;
  let fixture: ComponentFixture<ExpandableMenuComponent>;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ExpandableMenuComponent, RouterModule],
      providers: [provideRouter([
        { path: '', component: BlankPage },
        { path: 'settings', component: BlankPage },
        { path: 'settings/users', component: BlankPage },
        { path: 'settings/edit/:id', component: BlankPage },
        { path: 'rules', component: BlankPage },
        { path: 'rules/:id', component: BlankPage },
        { path: 'silences', component: BlankPage },
        { path: 'load-runs', component: BlankPage },
        { path: 'logs', component: BlankPage },
      ])],
    });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ExpandableMenuComponent);
    component = fixture.componentInstance;
  });

  const children = [{ id: 'rules', routerLink: '/rules' }, { id: 'silences', routerLink: '/silences' }];

  /** The header's link, as its RouterLink makes it (null: none). */
  function headerLink(): string | null {
    fixture.detectChanges();
    const header = fixture.debugElement.query(By.css('.juice-nav-group__header a.juice-nav__item'));
    if (!header) return null;
    const tree = header.injector.get(RouterLink).urlTree;
    return tree ? router.serializeUrl(tree) : null;
  }

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('opens while any of its pages is on display, not only its own link', async () => {
    component.item = group('/rules', children);
    await router.navigateByUrl('/silences?environment=prod');
    expect(component.open).toBeTrue();
    await router.navigateByUrl('/rules/42');
    expect(component.open).toBeTrue();
    await router.navigateByUrl('/logs');
    expect(component.open).toBeFalse();
  });

  it('opens and marks its page when the menu marks it by another path (activePaths: a link that redirects)', async () => {
    component.item = group('', [{ id: 'rules', routerLink: '/go/rules' }, { id: 'silences', routerLink: '/go/silences' }]);
    await router.navigateByUrl('/rules/42');
    fixture.detectChanges();
    expect(component.open).withContext('its links match nothing by themselves').toBeFalse();

    component.activeLink = '/go/rules';   // what the menu works out from the page's activePaths
    fixture.detectChanges();
    expect(component.open).toBeTrue();
    expect(panelOf(fixture).expanded).toBeTrue();
    const marked = fixture.nativeElement.querySelectorAll('.juice-nav-group__children a.active');
    expect(marked.length).toBe(1);
    expect(marked[0].getAttribute('aria-current')).toBe('page');

    component.activeLink = null;
    fixture.detectChanges();
    expect(component.open).toBeFalse();
  });

  it('marks a header with a page of its own when the menu says it is the entry on display (a page under it, or its activePaths)', async () => {
    component.item = group('/settings', [{ id: 'users', routerLink: '/settings/users' }]);
    await router.navigateByUrl('/settings/edit/3');
    component.activeLink = '/settings';
    fixture.detectChanges();
    expect(component.headerActive).toBeTrue();
    expect(fixture.nativeElement.querySelector('.juice-nav-group__header a').getAttribute('aria-current')).toBe('page');

    component.activeLink = '/settings/users';
    fixture.detectChanges();
    expect(component.headerActive).withContext('a page of the group is more specific').toBeFalse();
  });

  it('also opens on a page of it kept out of the menu', async () => {
    component.item = group('', [...children, { id: 'load-runs', routerLink: '/load-runs', inMenu: false }]);
    await router.navigateByUrl('/load-runs');
    expect(component.open).toBeTrue();
  });

  it('a header linking to its first page only opens and closes, and the page is highlighted, not the header', async () => {
    component.item = group('/rules', children);
    await router.navigateByUrl('/rules');
    expect(component.headerActive).toBeFalse();
    expect(headerLink()).toBeNull();
  });

  it('highlights and links a header that has a page of its own', async () => {
    component.item = group('/settings', children);
    await router.navigateByUrl('/settings');
    expect(component.headerActive).toBeTrue();
    expect(component.open).toBeTrue();
    expect(headerLink()).toBe('/settings');
  });

  it('a group without a link only opens and closes: never active by itself', async () => {
    component.item = group('', children);
    await router.navigateByUrl('/logs');
    expect(component.open).toBeFalse();
    expect(component.headerActive).toBeFalse();
    expect(headerLink()).toBeNull();
  });

  it('a link other pages of the group sit under (home) matches only itself', async () => {
    component.item = group('', [{ id: 'home', routerLink: '/' }, ...children]);
    await router.navigateByUrl('/logs');
    expect(component.open).toBeFalse();
    await router.navigateByUrl('/');
    expect(component.open).toBeTrue();
  });

  it('opens again on arriving at one of its pages after being closed by hand', async () => {
    component.item = group('', children);
    await router.navigateByUrl('/rules');
    fixture.detectChanges();
    const panel = panelOf(fixture);
    panel.close();
    await router.navigateByUrl('/silences');
    expect(panel.expanded).toBeTrue();
  });

  it('stays as the user left it when only the query string changes', async () => {
    component.item = group('', children);
    await router.navigateByUrl('/rules');
    fixture.detectChanges();
    const panel = panelOf(fixture);
    panel.close();
    await router.navigateByUrl('/rules?environment=prod');
    expect(panel.expanded).toBeFalse();
  });

  it('opens on pages under its own page that are not in the menu, unless that page is home', async () => {
    component.item = group('/settings', [{ id: 'users', routerLink: '/settings/users' }]);
    await router.navigateByUrl('/settings/edit/3');
    expect(component.open).toBeTrue();
    expect(component.headerActive).toBeFalse();
    component.item = group('/', children);
    await router.navigateByUrl('/logs');
    expect(component.open).toBeFalse();
  });

  it('marks a page of the group on a detail page and with a query string', async () => {
    component.item = group('', children);
    fixture.detectChanges();
    const marked = () => {
      fixture.detectChanges();
      return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.juice-nav-group__children a.active'))
        .map(e => e.textContent?.trim());
    };
    await router.navigateByUrl('/rules/42?tab=history#top');
    await fixture.whenStable();
    expect(marked().length).toBe(1);
    await router.navigateByUrl('/logs');
    await fixture.whenStable();
    expect(marked()).toEqual([]);
  });

  it('its header is a button that says whether the group is open and which list it controls', async () => {
    component.item = group('', children);
    component.isExpanded = true;
    await router.navigateByUrl('/logs');
    fixture.detectChanges();
    const header = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.juice-nav-group__header button')!;
    const list = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.juice-nav-group__children')!;
    expect(header.getAttribute('aria-expanded')).toBe('false');
    expect(header.getAttribute('aria-controls')).toBe(list.id);
    expect(list.hidden).toBeTrue();
    header.click();
    fixture.detectChanges();
    expect(header.getAttribute('aria-expanded')).toBe('true');
    expect(list.hidden).toBeFalse();
  });

  it('a header with a page of its own has a separate open/close button beside its link', async () => {
    component.item = group('/settings', children);
    component.isExpanded = true;
    await router.navigateByUrl('/logs');
    fixture.detectChanges();
    const toggle = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.juice-nav-group__toggle')!;
    expect(toggle.getAttribute('aria-label')).toBe('Configure');
    toggle.click();
    fixture.detectChanges();
    expect(component.expanded()).toBeTrue();
  });

  it('leaves out the pages marked inMenu: false', () => {
    component.item = group('/rules', [...children, { id: 'hidden', routerLink: '/hidden', inMenu: false }]);
    expect(component.children.map(c => c.id)).toEqual(['rules', 'silences']);
  });

  describe('counts', () => {
    let badges: MenuBadgeService;
    beforeEach(() => { badges = TestBed.inject(MenuBadgeService); });

    /** The counts drawn, as `menu id=text`, with `(header)` on the header's. */
    function drawn(): string[] {
      fixture.detectChanges();
      return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('juice-menu-badge:not([hidden])'))
        .map(b => `${b.dataset['menuId']}=${b.textContent?.trim()}${b.closest('.juice-nav-group__header') ? ' (header)' : ''}`);
    }

    it('shows a page\'s count beside it while the group is open, never on the header too', async () => {
      component.item = group('', children);
      component.isExpanded = true;
      await router.navigateByUrl('/rules');
      badges.set('silences', { count: 3, hint: '3 waiting' });
      expect(drawn()).toEqual(['silences=3']);
    });

    it('moves its pages\' counts, together, to the header while it is closed', async () => {
      component.item = group('', children);
      component.isExpanded = true;
      await router.navigateByUrl('/logs');
      badges.set('rules', 2);
      badges.set('silences', { count: 3, hint: '3 waiting' });
      expect(drawn()).toEqual(['configure=5 (header)', 'rules=2', 'silences=3']);
      // Those beside the pages are in the closed panel, out of sight; the header's tells what it adds up.
      const header = (fixture.nativeElement as HTMLElement).querySelector('.juice-nav-group__header juice-menu-badge')!;
      expect(header.getAttribute('title')).toBe('3 waiting');
    });

    it('moves the count back from the header in the same render the group opens in', async () => {
      component.item = group('', children);
      component.isExpanded = true;
      await router.navigateByUrl('/logs');
      badges.set('silences', 3);
      expect(drawn()).toContain('configure=3 (header)');
      panelOf(fixture).open();
      expect(drawn()).toEqual(['silences=3']);
    });

    it('puts the counts on the icons while the menu is folded', async () => {
      component.item = group('', children);
      component.isExpanded = false;
      await router.navigateByUrl('/logs');
      badges.set('silences', 3);
      fixture.detectChanges();
      const folded = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('juice-menu-badge'));
      expect(folded.length).toBe(3);
      expect(folded.every(b => b.classList.contains('folded'))).toBeTrue();
    });

    it('takes a count away once it is zero', async () => {
      component.item = group('', children);
      component.isExpanded = true;
      await router.navigateByUrl('/rules');
      badges.set('silences', 3);
      expect(drawn()).toEqual(['silences=3']);
      badges.set('silences', 0);
      expect(drawn()).toEqual([]);
    });
  });
});

// In the side menu, a group reads the entry on display from the menu (MenuActiveLink), which is current as soon as a navigation
// ends: its activeLink input only catches up at the next change detection.
describe('ExpandableMenuComponent in a side menu', () => {
  let fixture: ComponentFixture<ExpandableMenuComponent>;
  let router: Router;
  const menu = { activeLink: null as string | null };

  beforeEach(() => {
    menu.activeLink = null;
    TestBed.configureTestingModule({
      imports: [ExpandableMenuComponent, RouterModule],
      providers: [
        provideRouter([{ path: '**', component: BlankPage }]),
        { provide: MenuActiveLink, useValue: menu },
      ],
    });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ExpandableMenuComponent);
  });

  const expanded = () => panelOf(fixture).expanded;

  it('opens again, closed by hand, when its header is marked by its activePaths', async () => {
    fixture.componentInstance.item = group('/settings', [{ id: 'users', routerLink: '/settings/users' }]);
    fixture.detectChanges();
    panelOf(fixture).close();
    fixture.detectChanges();

    menu.activeLink = '/settings';           // the menu, on /x/1/detail, by the header's activePaths
    await router.navigateByUrl('/x/1/detail');
    fixture.detectChanges();
    expect(fixture.componentInstance.headerActive).toBeTrue();
    expect(expanded()).toBeTrue();
  });

  it('opens a group whose page kept out of the menu is marked by its activePaths', async () => {
    fixture.componentInstance.item = group('', [{ id: 'rules', routerLink: '/rules' }, { id: 'edit', routerLink: '/go/edit', inMenu: false }]);
    fixture.detectChanges();
    menu.activeLink = '/go/edit';
    await router.navigateByUrl('/n/tenants/a/edit');
    fixture.detectChanges();
    expect(expanded()).toBeTrue();
  });

  it('doesn\'t open again for a moment when leaving a page it was marked on, after it was closed by hand', async () => {
    fixture.componentInstance.item = group('', [{ id: 'rules', routerLink: '/go/rules' }]);
    menu.activeLink = '/go/rules';
    await router.navigateByUrl('/n/tenants/a/rules');
    fixture.detectChanges();
    const panel = panelOf(fixture);
    panel.close();
    fixture.detectChanges();
    const opened = jasmine.createSpy('opened');
    panel.opened.subscribe(opened);

    menu.activeLink = '/logs';               // another group's page
    await router.navigateByUrl('/logs');
    fixture.detectChanges();
    expect(opened).not.toHaveBeenCalled();
    expect(expanded()).toBeFalse();
  });
});
