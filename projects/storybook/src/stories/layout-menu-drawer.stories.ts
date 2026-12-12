import { signal } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideOAuthClient } from 'angular-oauth2-oidc';
import { of } from 'rxjs';
import { expect, userEvent, waitFor } from 'storybook/test';
import { MenuItem, MenuService } from '@juice-js/core';
import { IS_PRODUCTION, LayoutConfig, PageComponent } from '@juice-js/layout';
import { JuiceResponsive } from '@juice-js/ui';

/**
 * The phone's menu drawer (PageComponent below 768px). A group's header only opens and closes the group: the drawer stays open with the
 * focus on it. Following a link closes the drawer and gives the focus to Menu.
 */
const menu = [
  new MenuItem({ id: 'overview', label: 'Overview', routerLink: '/overview', icon: 'inbox', order: 1, children: [] }),
  new MenuItem({ id: 'delivery', label: 'Delivery', routerLink: '', icon: 'inbox', order: 2, children: [
    { id: 'routes', label: 'Routes', routerLink: '/routes', icon: 'inbox', order: 1 },
    { id: 'channels', label: 'Channels', routerLink: '/channels', icon: 'inbox', order: 2 },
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
        { provide: IS_PRODUCTION, useValue: true },
        { provide: LayoutConfig, useValue: new LayoutConfig({ brand: 'Pavellis', brandLogo: 'favicon.svg' }) },
        { provide: MenuService, useValue: { getMenu: () => of(menu) } },
        // The phone workspace whatever the frame's width.
        { provide: JuiceResponsive, useValue: { size: signal('mobile'), mobile: signal(true), tablet: signal(false), desktop: signal(false) } },
      ],
    }),
    moduleMetadata({ imports: [PageComponent] }),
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
