import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BreakpointObserver } from '@angular/cdk/layout';
import { Dialog } from '@angular/cdk/dialog';
import { NEVER, of } from 'rxjs';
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

/** The shell as a desktop, whatever the test browser's size. */
const desktop = { provide: BreakpointObserver, useValue: { isMatched: () => false, observe: () => of({ matches: false, breakpoints: {} }) } };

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
// on a cold load at 390px (the observer's first answer arriving after first paint).
describe('PageComponent on a phone', () => {
  beforeEach(() => {
    resetTheme();
    TestBed.configureTestingModule({
      imports: [PageComponent, OAuthModule.forRoot()],
      providers: [
        ...providers(),
        // A phone whose observer hasn't answered yet.
        { provide: BreakpointObserver, useValue: { isMatched: () => true, observe: () => NEVER } },
      ],
    });
  });

  it('starts in the phone mode, with the menu closed, before its first render', () => {
    const fixture = TestBed.createComponent(PageComponent);
    expect(fixture.componentInstance.isMobile).toBeTrue();
    expect(fixture.componentInstance.isSnavOpenned).toBeFalse();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('juice-shell')!.classList).toContain('mobile');
    expect((fixture.nativeElement as HTMLElement).querySelector('juice-sidebar')).toBeNull();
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
});
