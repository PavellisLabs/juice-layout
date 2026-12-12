import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Dialog } from '@angular/cdk/dialog';
import { of } from 'rxjs';
import { JuiceResponsive } from '@juice-js/ui';
import { LayoutConfig } from '../layout.config';
import { OAuthModule } from 'angular-oauth2-oidc';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { MenuItem, MenuService } from '@juice-js/core';
import { PageComponent } from './page.component';
import { IS_PRODUCTION } from '../layout.config';
import { LayoutService } from '../layout.service';
import { SearchService } from '../services/search.service';
import { SearchablePage } from '../services/searchable-page';
import { PageSwitcherService } from '../services/page-switcher.service';
import { key, resetTheme } from '../testing.spec';

const providers = () => [
  { provide: IS_PRODUCTION, useValue: true },
  provideHttpClient(withXhr(), withInterceptorsFromDi()),
  provideTranslateService(),
  provideRouter([]),
  { provide: MenuService, useValue: { getMenu: () => of([
    new MenuItem({ id: 'inbox', label: 'Inbox', routerLink: '/inbox', icon: 'inbox', order: 1, children: [] }),
  ]) } },
];

/** The viewport range as JuiceResponsive reports it, whatever the test browser's size. */
const viewport = (size: 'mobile' | 'tablet' | 'desktop') => ({
  provide: JuiceResponsive,
  useValue: { size: signal(size), mobile: signal(size === 'mobile'), tablet: signal(size === 'tablet'), desktop: signal(size === 'desktop') },
});
const desktop = viewport('desktop');

describe('PageComponent', () => {
  let component: PageComponent;
  let fixture: ComponentFixture<PageComponent>;
  let search: SearchService;
  let page: jasmine.SpyObj<SearchablePage>;

  beforeEach(() => {
    resetTheme();
    TestBed.configureTestingModule({
      imports: [PageComponent, OAuthModule.forRoot()],
      providers: [...providers(), desktop],
    });
    fixture = TestBed.createComponent(PageComponent);
    component = fixture.componentInstance;
    search = TestBed.inject(SearchService);
    page = jasmine.createSpyObj<SearchablePage>('SearchablePage', ['onSearch']);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.inject(Dialog).closeAll();
    resetTheme();
  });

  const host = () => fixture.nativeElement as HTMLElement;

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders as the standard workspace: header, sidebar and the main content', () => {
    expect(host().querySelector('juice-shell juice-header')).toBeTruthy();
    expect(host().querySelector('juice-shell juice-sidebar juice-nav-menu')).toBeTruthy();
    expect(host().querySelector('#main-content')!.getAttribute('role')).toBe('main');
  });

  it('the skip link is the first tab stop and moves the focus to the content', () => {
    const link = host().querySelector<HTMLAnchorElement>('a.juice-skip-link')!;
    const focusables = host().querySelectorAll('a[href], button');
    expect(focusables[0]).toBe(link);
    link.click();
    expect(document.activeElement).toBe(host().querySelector('#main-content'));
  });

  describe('the sidebar fold', () => {
    const toggle = () => host().querySelector<HTMLButtonElement>('.juice-sidebar__toggle')!;

    it('is named, says its state with aria-expanded, and is remembered under IS_MENU_OPEN', () => {
      expect(toggle().getAttribute('aria-label')).toBe('Expand menu');
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(host().querySelector('juice-sidebar')!.classList).toContain('juice-sidebar--collapsed');

      toggle().click();
      fixture.detectChanges();
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      expect(toggle().getAttribute('aria-label')).toBe('Collapse menu');
      expect(localStorage.getItem(LayoutService.MENU_OPEN)).toBe('true');
      expect(host().querySelector('juice-sidebar')!.classList).not.toContain('juice-sidebar--collapsed');
    });

    it('starts as a 2.x app left it (IS_MENU_OPEN)', () => {
      localStorage.setItem(LayoutService.MENU_OPEN, 'true');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ imports: [PageComponent, OAuthModule.forRoot()], providers: [...providers(), desktop] });
      const f = TestBed.createComponent(PageComponent);
      f.detectChanges();
      const t = (f.nativeElement as HTMLElement).querySelector('.juice-sidebar__toggle')!;
      expect(t.getAttribute('aria-expanded')).toBe('true');
      expect((f.nativeElement as HTMLElement).querySelector('.juice-nav__label')!.classList).not.toContain('juice-sr-only');
    });
  });

  describe('the page switcher', () => {
    it('opens on Ctrl+K and on ⌘K in a modal dialog that traps the focus; Escape closes it and gives the focus back', async () => {
      const opener = host().querySelector<HTMLButtonElement>('[data-testid=page-switcher-open]')!;
      opener.focus();
      for (const init of [{ ctrlKey: true }, { metaKey: true }]) {
        key(document.body, 'k', init);
        fixture.detectChanges();
        await fixture.whenStable();
        const container = document.querySelector<HTMLElement>('.cdk-dialog-container')!;
        expect(container).withContext(JSON.stringify(init)).toBeTruthy();
        expect(container.getAttribute('aria-modal')).toBe('true');
        expect(container.querySelectorAll('.cdk-focus-trap-anchor').length).toBe(0);   // the trap's anchors sit around it
        expect(container.parentElement!.querySelectorAll('.cdk-focus-trap-anchor').length).toBe(2);
        expect(container.contains(document.activeElement)).withContext('focus moved into the dialog').toBeTrue();

        key(document.activeElement!, 'Escape');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(document.querySelector('.cdk-dialog-container')).toBeNull();
        expect(TestBed.inject(PageSwitcherService).isOpen()).toBeFalse();
        expect(document.activeElement).withContext('focus given back').toBe(opener);
      }
    });
  });

  // The shell binds the active page from its own outlet lifecycle rather than from
  // router events. That is what makes the box track the page (US1) and what keeps it
  // correct when a navigation is interrupted or a component is reused (US3).
  describe('outlet wiring', () => {
    it('binds a page that declares search support (FR-001, FR-002)', () => {
      component.onPageActivate(page);
      expect(search.isEnabled()).toBe(true);
    });

    it('binds nothing for a page that declares no support (FR-003)', () => {
      component.onPageActivate({ notSearchable: true });
      expect(search.isEnabled()).toBe(false);
    });

    it('unbinds when the page goes away', () => {
      component.onPageActivate(page);
      component.onPageDeactivate();
      expect(search.isEnabled()).toBe(false);
    });

    it('re-entering a page binds it again — the tenth visit equals the first (FR-006)', () => {
      component.onPageActivate(page);
      component.onPageDeactivate();
      component.onPageActivate(page);

      expect(search.isEnabled()).toBe(true);

      search.submit('abc');
      expect(page.onSearch).toHaveBeenCalledWith('abc', undefined);
    });

    it('keeps the binding while the outlet does not deactivate (FR-006, defect D3)', () => {
      component.onPageActivate(page);

      expect(search.isEnabled()).toBe(true);
      search.submit('abc');
      expect(page.onSearch).toHaveBeenCalledWith('abc', undefined);
    });
  });
});

// The mode is known before the first render: drawn as desktop and then switched to a phone's, the shell shifted the page
// on a cold load at 390px. JuiceResponsive reads the media queries synchronously.
describe('PageComponent on a phone', () => {
  beforeEach(() => {
    resetTheme();
    TestBed.configureTestingModule({
      imports: [PageComponent, OAuthModule.forRoot()],
      providers: [...providers(), viewport('mobile')],
    });
  });

  it('shows the brand as its mark, keeps the menu button, and moves go-to-page, theme and accent into "More"', async () => {
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('juice-shell')!.getAttribute('data-workspace')).toBe('mobile');
    expect(el.querySelector('[data-testid="menu-button"]')).toBeTruthy();
    expect(el.querySelector('a.home--mark img')).toBeTruthy();
    expect(el.querySelector('a.home--mark')!.getAttribute('aria-label')).toBeTruthy();
    expect(el.querySelector('[data-testid="page-switcher-open"]')).toBeNull();
    expect(el.querySelector('juice-palette-switch')).toBeNull();
    expect(el.querySelector('juice-dark-mode')).toBeNull();
    expect(el.querySelector('juice-header-more')).toBeTruthy();
    expect(el.querySelector('juice-bottom-nav')).toBeNull(); // the drawer is the default
  });

  it('"More" is a menu: theme and accent as radio items, go to page opens the switcher', async () => {
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-testid="header-more"]')!.click();
    await fixture.whenStable();
    const menu = document.querySelector<HTMLElement>('.juice-menu--more')!;
    expect(menu.getAttribute('role')).toBe('menu');
    expect(menu.querySelectorAll('[role="menuitemradio"]').length).toBe(7); // 3 modes + 4 accents
    expect(menu.querySelectorAll('[role="menuitemradio"][aria-checked="true"]').length).toBe(2);
    const dark = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]')).find(b => b.textContent?.includes('Dark'))!;
    dark.click();
    await fixture.whenStable();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-testid="header-more"]')!.click();
    await fixture.whenStable();
    document.querySelector<HTMLElement>('[data-testid="more-go-to-page"]')!.click();
    await fixture.whenStable();
    expect(TestBed.inject(PageSwitcherService).isOpen()).toBeTrue();
  });

  it('starts in the phone mode, with the menu closed, before its first render', () => {
    const fixture = TestBed.createComponent(PageComponent);
    expect(fixture.componentInstance.isMobile).toBeTrue();
    expect(fixture.componentInstance.isSnavOpenned).toBeFalse();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('juice-shell')!.classList).toContain('mobile');
    expect((fixture.nativeElement as HTMLElement).querySelector('juice-sidebar')).toBeNull();
  });

  it('opens the page switcher full screen', async () => {
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    TestBed.inject(PageSwitcherService).open();
    await fixture.whenStable();
    const pane = document.querySelector<HTMLElement>('.juice-page-switcher-panel--fullscreen')!;
    expect(pane).toBeTruthy();
    const r = pane.getBoundingClientRect();
    expect(Math.round(r.top)).toBe(0);
    expect(Math.round(r.width)).toBeGreaterThanOrEqual(document.documentElement.clientWidth); // the whole screen (the test page may have a scrollbar)
    TestBed.inject(Dialog).closeAll();
  });

  it('the menu drawer is a column with the page beside it, never the full screen', async () => {
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-testid="menu-button"]')!.click();
    await fixture.whenStable();
    const host = (fixture.nativeElement as HTMLElement).querySelector('juice-side-panel')!;
    expect(host.classList).not.toContain('juice-side-panel--sheet');
  });

  it('opens the menu in a side panel and closes it on Escape', async () => {
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const button = el.querySelector<HTMLButtonElement>('juice-header button[aria-expanded]')!;
    button.focus();
    button.click();
    await fixture.whenStable();
    const panel = el.querySelector<HTMLElement>('.juice-side-panel__panel')!;
    expect(panel.getAttribute('role')).toBe('dialog');
    expect(panel.querySelector('juice-nav-menu')).toBeTruthy();
    key(document.activeElement!, 'Escape');
    await fixture.whenStable();
    expect(el.querySelector('.juice-side-panel__panel')).toBeNull();
    expect(fixture.componentInstance.isSnavOpenned).toBeFalse();
  });

  it('a group in the drawer expands without closing it; following a link closes it and gives the focus to Menu', async () => {
    TestBed.overrideProvider(MenuService, { useValue: { getMenu: () => of([
      new MenuItem({ id: 'delivery', label: 'Delivery', routerLink: '', icon: 'inbox', order: 1, children: [
        { id: 'routes', label: 'Routes', routerLink: '/routes', icon: 'inbox', order: 1 },
      ] }),
    ]) } });
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const menu = el.querySelector<HTMLButtonElement>('[data-testid="menu-button"]')!;
    menu.click(); // a tap: WebKit never focuses Menu
    await fixture.whenStable();
    const group = el.querySelector<HTMLButtonElement>('.juice-side-panel__panel button.juice-nav__item[aria-expanded]')!;
    group.focus();
    group.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.isSnavOpenned).toBeTrue();
    expect(group.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(group);

    const link = el.querySelector('.juice-side-panel__panel a[href*="routes"]')!;
    fixture.componentInstance.hideSidenavOnMobile({ target: link } as unknown as Event);
    await fixture.whenStable();
    expect(el.querySelector('.juice-side-panel__panel')).toBeNull();
    expect(document.activeElement).toBe(menu);

    // A host's own call, without an event, still closes it (the public method's 3.2.1 behaviour).
    menu.click();
    await fixture.whenStable();
    expect(el.querySelector('.juice-side-panel__panel')).not.toBeNull();
    fixture.componentInstance.hideSidenavOnMobile();
    await fixture.whenStable();
    expect(el.querySelector('.juice-side-panel__panel')).toBeNull();
  });
});

describe('PageComponent with a bottom bar', () => {
  const items = (n: number) => Array.from({ length: n }, (_, i) =>
    new MenuItem({ id: `s${i}`, label: `Section ${i}`, routerLink: `/s${i}`, icon: 'inbox', order: i, children: [] }));
  const create = (n: number, mobileNav: 'drawer' | 'bottom-bar' = 'bottom-bar') => {
    resetTheme();
    TestBed.configureTestingModule({
      imports: [PageComponent, OAuthModule.forRoot()],
      providers: [...providers(), viewport('mobile'), { provide: MenuService, useValue: { getMenu: () => of(items(n)) } },
        { provide: LayoutConfig, useValue: new LayoutConfig({ brand: 'Juice', mobileNav }) }],
    });
    const fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    return fixture;
  };

  it('shows the top-level sections at the bottom when the product asks for it and has five or fewer', async () => {
    const fixture = create(5);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const links = el.querySelectorAll('juice-bottom-nav a');
    expect(links.length).toBe(5);
    expect(el.querySelector('juice-bottom-nav nav')!.getAttribute('aria-label')).toBeTruthy();
    expect(el.querySelector('[data-testid="menu-button"]')).toBeTruthy(); // the drawer stays reachable
  });

  it('keeps the drawer alone with six sections, and warns in dev mode', async () => {
    const warn = spyOn(console, 'warn');
    const fixture = create(6);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('juice-bottom-nav a').length).toBe(0);
    expect(warn).toHaveBeenCalledWith(jasmine.stringMatching(/6 top-level entries/));
  });
});

describe('PageComponent on a tablet', () => {
  let fixture: ComponentFixture<PageComponent>;
  beforeEach(async () => {
    resetTheme();
    localStorage.setItem(LayoutService.MENU_OPEN, 'true'); // a desktop viewer kept it open: the tablet still starts on the rail
    TestBed.configureTestingModule({ imports: [PageComponent, OAuthModule.forRoot()], providers: [...providers(), viewport('tablet')] });
    fixture = TestBed.createComponent(PageComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  });
  afterEach(() => resetTheme());
  const el = () => fixture.nativeElement as HTMLElement;

  it('draws the icon rail, with accent and theme in "More" and the page switcher in the toolbar', () => {
    expect(el().querySelector('juice-shell')!.getAttribute('data-workspace')).toBe('tablet');
    const sidebar = el().querySelector('juice-sidebar')!;
    expect(sidebar.classList).toContain('juice-sidebar--collapsed');
    expect(sidebar.classList).toContain('juice-sidebar--overlay');
    expect(el().querySelector('juice-header-more')).toBeTruthy();
    expect(el().querySelector('[data-testid="page-switcher-open"]')).toBeTruthy();
    expect(el().querySelector('juice-palette-switch')).toBeNull();
  });

  it('unfolds over the content without changing the remembered desktop choice; Escape folds it and refocuses the toggle', async () => {
    const toggle = el().querySelector<HTMLButtonElement>('.juice-sidebar__toggle')!;
    toggle.click();
    await fixture.whenStable();
    const sidebar = el().querySelector('juice-sidebar')!;
    expect(sidebar.classList).toContain('juice-sidebar--floating');
    expect(el().querySelector('.juice-sidebar__scrim')).toBeTruthy();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(localStorage.getItem(LayoutService.MENU_OPEN)).toBe('true');
    key(el().querySelector('juice-nav-menu a')!, 'Escape');
    await fixture.whenStable();
    expect(sidebar.classList).not.toContain('juice-sidebar--floating');
    expect(document.activeElement).toBe(toggle);
    expect(localStorage.getItem(LayoutService.MENU_OPEN)).toBe('true');
  });

  it('keeps the focus inside while it floats, and Escape folds it wherever the focus is (#52)', async () => {
    const toggle = el().querySelector<HTMLButtonElement>('.juice-sidebar__toggle')!;
    toggle.click();
    await fixture.whenStable();
    const sidebar = el().querySelector('juice-sidebar')!;
    expect(sidebar.querySelectorAll('.cdk-focus-trap-anchor').length).toBe(2);
    (document.activeElement as HTMLElement | null)?.blur();
    key(document.body, 'Escape');
    await fixture.whenStable();
    expect(sidebar.classList).not.toContain('juice-sidebar--floating');
    expect(sidebar.querySelectorAll('.cdk-focus-trap-anchor').length).toBe(0);
    expect(document.activeElement).toBe(toggle);
  });

  it('following a link folds it and moves the focus to the page it opened (#52)', async () => {
    el().querySelector<HTMLButtonElement>('.juice-sidebar__toggle')!.click();
    await fixture.whenStable();
    fixture.componentInstance.onRailNavigate({ target: el().querySelector('juice-nav-menu a') } as unknown as Event);
    await fixture.whenStable();
    expect(el().querySelector('juice-sidebar')!.classList).not.toContain('juice-sidebar--floating');
    expect(document.activeElement?.id).toBe('main-content');
  });

  it('a click on the scrim folds it', async () => {
    el().querySelector<HTMLButtonElement>('.juice-sidebar__toggle')!.click();
    await fixture.whenStable();
    el().querySelector<HTMLElement>('.juice-sidebar__scrim')!.click();
    await fixture.whenStable();
    expect(el().querySelector('juice-sidebar')!.classList).not.toContain('juice-sidebar--floating');
  });
});
