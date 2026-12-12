import { computed, signal } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { provideTranslateService } from '@ngx-translate/core';
import { expect, waitFor } from 'storybook/test';
import { CorrelationState, InboxItem, InboxPanelComponent, InboxService, NotificationBellComponent } from '@juice-js/notifications';

/**
 * The inbox: the bell opens it as a drawer at the end edge (full screen on a phone). The items cover every priority, long titles, a
 * recovered and a cancelled item, an approval, and more groups than fit on one row. The data is a stand-in for InboxService.
 */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const item = (id: string, over: Partial<InboxItem>): InboxItem => ({
  id, type: 'alert.firing', group: 'general', title: '', body: '', url: null, actions: null, actionable: false, priority: 'normal',
  createdAt: ago(5), readAt: null, archivedAt: null, ...over,
});
const corr = (state: CorrelationState, outcome: string | null = null) => ({ state, outcome, acknowledgedBy: null, resolvedAt: null });
const ITEMS: InboxItem[] = [
  item('1', { priority: 'critical', title: 'Error rate above 5%: checkout-api · production', body: '5.8% of 1,204 requests failed in the last 10 min.', createdAt: ago(2) }),
  item('2', { priority: 'high', title: 'Traffic stopped: payments-worker · production', body: '0 requests in the last 10 min, after 83 a minute.', createdAt: ago(13),
    correlation: corr('open', null) }),
  item('3', { priority: 'high', title: 'Traffic stopped: search-api · staging', body: '0 requests in the last 10 min, after 12 a minute.', createdAt: ago(48),
    correlation: corr('resolved', 'Recovered') }),
  item('4', { group: 'approvals', type: 'deploy.approval', actionable: true, title: 'Approve the deploy of billing-api 2.4.1 to production',
    body: 'Requested by the release pipeline: 3 changes since 2.4.0.', createdAt: ago(75),
    actions: [{ id: 'approve', label: 'Approve' }, { id: 'reject', label: 'Reject' }], correlation: corr('open', null) }),
  item('5', { group: 'approvals', title: 'Approve the access request of a contractor to the analytics workspace for the quarter-end close',
    createdAt: ago(60 * 26), readAt: ago(60 * 20), correlation: corr('cancelled', null) }),
  item('6', { priority: 'low', group: 'system', title: 'Weekly summary: 14 alerts fired, 13 recovered, median time to recover 6 minutes',
    createdAt: ago(60 * 24 * 3), readAt: ago(60 * 24 * 2) }),
];
const GROUPS = [['general', 'General'], ['approvals', 'Approvals'], ['system', 'System'], ['releases', 'Releases'], ['security', 'Security']];
/** More groups than the drawer holds on one row: More takes the rest. */
const MANY_GROUPS = [...GROUPS, ['deployments', 'Deployments'], ['billing', 'Billing'], ['compliance', 'Compliance'], ['incidents', 'Incidents'],
  ['maintenance', 'Maintenance'], ['capacity', 'Capacity'], ['access', 'Access requests']];

/** A stand-in for InboxService with the panel's reads and writes, kept in memory. */
function fakeInbox(groups = GROUPS) {
  const items = signal(ITEMS);
  const group = signal<string | null>(null);
  const actionableOnly = signal(false);
  const unreadIn = (key: string | null) => items().filter((i) => !i.readAt && (key === null || i.group === key)).length;
  const read = (i: InboxItem, on = true) => items.update((all) => all.map((x) => (x.id === i.id ? { ...x, readAt: on ? new Date().toISOString() : null } : x)));
  return {
    acknowledgeEnabled: true,
    counts: computed(() => ({ unread: unreadIn(null), actionableOpen: 1, groups: groups.map(([key, name], position) => ({ key, name, position, open: 0, unread: unreadIn(key) })) })),
    unread: computed(() => unreadIn(null)),
    actionableOpen: computed(() => 1),
    items: computed(() => items().filter((i) => (group() === null || i.group === group()) && (!actionableOnly() || i.actionable))),
    group: group.asReadonly(),
    actionableOnly: actionableOnly.asReadonly(),
    loading: signal(false).asReadonly(),
    hasMore: signal(true).asReadonly(),
    error: signal(false).asReadonly(),
    actionErrors: signal(new Map<string, string>()).asReadonly(),
    start() {}, stop() {}, reload() {}, loadMore() {},
    showGroup: (key: string | null) => group.set(key),
    showActionableOnly: (only: boolean) => actionableOnly.set(only),
    pending: () => false,
    markRead: async (i: InboxItem, on = true) => read(i, on),
    readAll: async () => items.update((all) => all.map((x) => ({ ...x, readAt: x.readAt ?? new Date().toISOString() }))),
    archive: async (i: InboxItem) => items.update((all) => all.filter((x) => x.id !== i.id)),
    act: async () => {}, acknowledge: async () => {},
  };
}

const meta: Meta = {
  title: 'Notifications/Inbox',
  decorators: [
    applicationConfig({ providers: [provideTranslateService()] }),
    moduleMetadata({ imports: [InboxPanelComponent, NotificationBellComponent], providers: [{ provide: InboxService, useFactory: fakeInbox }] }),
  ],
};
export default meta;

const panel = (width: number, groups = GROUPS): StoryObj => ({
  ...(groups !== GROUPS && { decorators: [moduleMetadata({ providers: [{ provide: InboxService, useFactory: () => fakeInbox(groups) }] })] }),
  render: () => ({
    template: `<div style="box-sizing: border-box; width: min(${width}px, 100%); height: 720px; border: 1px solid var(--juice-color-border); background: var(--juice-color-surface-raised); color: var(--juice-color-text)">
      <juice-inbox-panel [followLinks]="false" closable /></div>`,
  }),
});
/** The panel as the drawer holds it, at the narrowest and widest drawer. */
export const Panel360 = panel(360);
export const Panel480 = panel(480);
/** Many groups at the drawer's width (420) and on a phone (390): the groups that fit, then More with the rest and their counts. */
export const ManyGroups420 = panel(420, MANY_GROUPS);
export const ManyGroups390 = panel(390, MANY_GROUPS);
/** A group chosen from More: the button shows it with its count, so the choice stays in sight. */
export const ManyGroupsChosenInMore: StoryObj = {
  ...panel(420, MANY_GROUPS),
  play: async ({ canvasElement }) => {
    const more = await waitFor(() => { const b = canvasElement.querySelector<HTMLButtonElement>('[data-testid="inbox-groups-more"]'); expect(b).toBeTruthy(); return b!; });
    more.click();
    const maintenance = await waitFor(() => { const i = [...canvasElement.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')].find((b) => b.textContent!.includes('Maintenance')); expect(i).toBeTruthy(); return i!; });
    maintenance.click();
    await waitFor(() => expect(canvasElement.querySelector('[data-testid="inbox-groups-more"]')!.textContent).toContain('Maintenance'));
  },
};

const bell: StoryObj['render'] = () => ({
  template: `<div style="display: flex; justify-content: flex-end; padding: 8px"><juice-notification-bell [followLinks]="false" /></div>`,
});
const openBell = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  (canvasElement.querySelector('[data-testid="notification-bell"]') as HTMLButtonElement).click();
};
/** The bell opens the drawer at the end edge; Escape, the close button or the scrim closes it. */
export const DrawerDesktop: StoryObj = { render: bell, globals: { viewport: { value: 'desktop' } }, play: openBell };
export const DrawerTablet: StoryObj = { render: bell, globals: { viewport: { value: 'tablet' } }, play: openBell };
export const DrawerMobileFullscreen: StoryObj = { render: bell, globals: { viewport: { value: 'mobile360' } }, play: openBell };
