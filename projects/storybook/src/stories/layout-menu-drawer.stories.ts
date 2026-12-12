import { signal } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { of } from 'rxjs';
import { expect, userEvent, waitFor } from 'storybook/test';
import { MenuItem, MenuService } from '@juice-js/core';
import { provideJuiceIcons } from '@juice-js/icons';
import { IS_PRODUCTION, LAYOUT_ICONS, LayoutConfig, MATERIAL_ICON_ALIASES, PageComponent } from '@juice-js/layout';
import { JuiceResponsive } from '@juice-js/ui';

/**
 * The phone's menu drawer (PageComponent below 768px). A group's header only opens and closes the group: the drawer stays open with the
 * focus on it. Following a link closes the drawer and gives the focus to Menu.
 */
const menu = [
  new MenuItem({ id: 'overview', label: 'Overview', routerLink: '/overview', icon: 'dashboard', order: 1, children: [] }),
  new MenuItem({ id: 'delivery', label: 'Delivery', routerLink: '', icon: 'outbox', order: 2, children: [
    { id: 'routes', label: 'Routes', routerLink: '/routes', icon: 'alt_route', order: 1 },
    { id: 'channels', label: 'Channels', routerLink: '/channels', icon: 'cable', order: 2 },
  ] }),
];

const meta: Meta = {
  title: 'Layout/Menu drawer',
  decorators: [
    applicationConfig({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        provideHttpClient(),
        provideTranslateService(),
        provideOAuthClient(),
        provideJuiceIcons(LAYOUT_ICONS),
        provideJuiceIcons(MATERIAL_ICON_ALIASES),   // the menu's icon names, as the Consoles register them
        { provide: IS_PRODUCTION, useValue: true },
        { provide: LayoutConfig, useValue: new LayoutConfig({ brand: 'Pavellis', brandLogo: 'favicon.svg' }) },
        { provide: MenuService, useValue: { getMenu: () => of(menu) } },
        // The phone workspace whatever the frame's width.
        { provide: JuiceResponsive, useValue: { size: signal('mobile'), mobile: signal(true), tablet: signal(false), desktop: signal(false) } },
      ],
    }),
    moduleMetadata({ imports: [PageComponent] }),
    // The shell keeps its own theme (juice.theme): the toolbar's Mode and Accent reach it through that record.
    (story, { globals }) => {
      localStorage.setItem('juice.theme', JSON.stringify({ v: 1, mode: globals['mode'] ?? 'light', accent: globals['accent'], density: globals['density'] }));
      return story();
    },
  ],
  globals: { viewport: { value: 'mobile' }, pointer: 'touch' },
};
export default meta;

export const GroupKeepsTheDrawerOpen: StoryObj = {
  render: () => ({ template: `<app-page />` }),
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const button = await waitFor(() => {
      const b = canvasElement.querySelector<HTMLButtonElement>('[data-testid="menu-button"]');
      if (!b) throw new Error('no Menu button');
      return b;
    });
    await userEvent.click(button);
    const group = await waitFor(() => {
      const g = doc.querySelector<HTMLButtonElement>('.juice-side-panel__panel button.juice-nav__item[aria-expanded]');
      if (!g) throw new Error('no group');
      return g;
    });
    await userEvent.click(group);
    await waitFor(() => expect(group.getAttribute('aria-expanded')).toBe('true'));
    await expect(doc.querySelector('.juice-side-panel__panel')).not.toBeNull();
    await expect(doc.activeElement).toBe(group);

    // Enter on the group closes it again; the drawer still stays.
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(group.getAttribute('aria-expanded')).toBe('false'));
    await expect(doc.querySelector('.juice-side-panel__panel')).not.toBeNull();

    await userEvent.click(group);
    await userEvent.click(await waitFor(() => doc.querySelector<HTMLAnchorElement>('.juice-side-panel__panel a[href*="routes"]')!));
    await waitFor(() => expect(doc.querySelector('.juice-side-panel__panel')).toBeNull());
    await expect(doc.activeElement).toBe(button);
  },
};

/**
 * The Observability Console's shape: pages, groups that open on their first page (a toggle button, no page of their own), and a group
 * with a page of its own (its header is a link, with a chevron beside it that only opens and closes).
 */
const observabilityMenu = [
  new MenuItem({ id: 'overview', label: 'Overview', routerLink: '/overview', icon: 'dashboard', order: 1, children: [] }),
  new MenuItem({ id: 'services', label: 'Services', routerLink: '/services', icon: 'hub', order: 2, children: [] }),
  new MenuItem({ id: 'explore', label: 'Explore', routerLink: '/traces', icon: 'explore', order: 3, replaceChildRouterLink: false, children: [
    { id: 'traces', label: 'Traces', routerLink: '/traces', icon: 'timeline', order: 1 },
    { id: 'logs', label: 'Logs', routerLink: '/logs', icon: 'notes', order: 2 },
  ] }),
  new MenuItem({ id: 'alerts', label: 'Alerts', routerLink: '/alerts', icon: 'campaign', order: 4, replaceChildRouterLink: false, children: [
    { id: 'rules', label: 'Rules', routerLink: '/alerts/rules', icon: 'rule', order: 1 },
    { id: 'silences', label: 'Silences', routerLink: '/alerts/silences', icon: 'notifications_paused', order: 2 },
  ] }),
];

export const ObservabilityStyleMenu: StoryObj = {
  decorators: [applicationConfig({ providers: [{ provide: MenuService, useValue: { getMenu: () => of(observabilityMenu) } }] })],
  render: () => ({ template: `<app-page />` }),
  play: async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const panel = () => doc.querySelector('.juice-side-panel__panel');
    const find = (selector: string) => waitFor(() => {
      const el = doc.querySelector<HTMLElement>(selector);
      if (!el) throw new Error(`no ${selector}`);
      return el;
    });
    const button = await find('[data-testid="menu-button"]');
    await userEvent.click(button);
    // A group that opens on its first page: a toggle button.
    const explore = await find('.juice-side-panel__panel button.juice-nav__item[aria-expanded]');
    await expect(explore.textContent).toContain('Explore');
    await userEvent.click(explore);
    await waitFor(() => expect(explore.getAttribute('aria-expanded')).toBe('true'));
    await expect(panel()).not.toBeNull();
    // A group with a page of its own: the chevron only opens it; the drawer stays.
    const chevron = await find('.juice-side-panel__panel .juice-nav-group__toggle');
    await userEvent.click(chevron);
    await waitFor(() => expect(chevron.getAttribute('aria-expanded')).toBe('true'));
    await expect(panel()).not.toBeNull();
    await expect(doc.activeElement).toBe(chevron);
    // Its header is a link: following it closes the drawer and gives the focus to Menu.
    await userEvent.click(chevron.closest('.juice-nav-group__header')!.querySelector('a')!);
    await waitFor(() => expect(panel()).toBeNull());
    await expect(doc.activeElement).toBe(button);
  },
};
