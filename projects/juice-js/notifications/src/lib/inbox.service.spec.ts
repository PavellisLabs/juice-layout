import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { InboxService } from './inbox.service';
import { API, FakeHub, ME, TENANT, counts, item, jwt, providers } from './testing.spec-helpers';

describe('InboxService', () => {
  let http: HttpTestingController;
  let hub: FakeHub;
  let inbox: InboxService;

  function start(token = jwt({ platform_tenant: TENANT })) {
    hub = new FakeHub();
    TestBed.configureTestingModule({ providers: providers(hub, token) });
    http = TestBed.inject(HttpTestingController);
    inbox = TestBed.inject(InboxService);
    inbox.start();
  }

  /** Answers the counts and a page of the inbox. */
  function answer(unread: number, page: ReturnType<typeof item>[], query: Record<string, string> = {}) {
    http.expectOne(`${ME}/inbox/counts`).flush(counts(unread));
    const req = http.expectOne((r) => r.url === `${ME}/inbox`);
    for (const [key, value] of Object.entries(query)) {
      expect(req.request.params.get(key)).toBe(value);
    }
    req.flush(page);
  }

  afterEach(() => http.verify());

  const settled = () => new Promise((resolve) => setTimeout(resolve));

  it('loads the counts and the first page, and connects to the hub for the token\'s tenant', () => {
    start();
    answer(2, [item('a'), item('b')], { limit: '2' });
    expect(inbox.unread()).toBe(2);
    expect(inbox.items().map((i) => i.id)).toEqual(['a', 'b']);
    expect(inbox.hasMore()).toBeTrue();
    expect(hub.last.url).toBe(`${API}/hubs/inbox`);
    expect(hub.last.tenant).toBe(TENANT);
    // Started once, however often it is asked.
    inbox.start();
    expect(hub.connections.length).toBe(1);
  });

  it('waits for a tenant before starting', () => {
    start(jwt({ sub: 'nobody' }));
    http.expectNone(() => true);
    expect(hub.connections.length).toBe(0);
  });

  it('pages on from the last item', () => {
    start();
    answer(3, [item('a'), item('b')]);
    inbox.loadMore();
    const req = http.expectOne((r) => r.url === `${ME}/inbox`);
    expect(req.request.params.get('before')).toBe('b');
    req.flush([item('c')]);
    expect(inbox.items().map((i) => i.id)).toEqual(['a', 'b', 'c']);
    expect(inbox.hasMore()).toBeFalse();
  });

  it('shows a group or the actionable items, reloading the first page', () => {
    start();
    answer(1, [item('a')]);
    inbox.showGroup('approval');
    http.expectOne((r) => r.url === `${ME}/inbox` && r.params.get('group') === 'approval').flush([item('x', { group: 'approval' })]);
    inbox.showActionableOnly(true);
    http.expectOne((r) => r.url === `${ME}/inbox` && r.params.get('actionable') === 'true' && r.params.get('group') === 'approval').flush([]);
    expect(inbox.items()).toEqual([]);
  });

  it('marks an item read at once, then as the API answers, and reloads the counts', async () => {
    start();
    answer(1, [item('a')]);
    const done = inbox.markRead(inbox.items()[0]);
    expect(inbox.items()[0].readAt).not.toBeNull();
    http.expectOne(`${ME}/inbox/a/read`).flush(item('a', { readAt: '2026-11-17T09:00:00Z' }));
    await done;
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    expect(inbox.items()[0].readAt).toBe('2026-11-17T09:00:00Z');
    expect(inbox.unread()).toBe(0);
  });

  it('puts the server\'s state back when a change fails', async () => {
    start();
    answer(1, [item('a')]);
    const done = inbox.archive(inbox.items()[0]);
    expect(inbox.items()).toEqual([]);
    http.expectOne(`${ME}/inbox/a/archive`).flush({ code: 'not_found' }, { status: 404, statusText: 'Not Found' });
    await done;
    answer(1, [item('a')]);
    expect(inbox.items().map((i) => i.id)).toEqual(['a']);
    expect(inbox.error()).toBeNull();
  });

  it('follows the hub: added reloads, changed refreshes the items shown, reconnected reloads', async () => {
    start();
    answer(1, [item('a'), item('b')]);
    hub.last.handlers.changed({ kind: 'added', items: ['n'] });
    answer(2, [item('n'), item('a')]);
    expect(inbox.items()[0].id).toBe('n');

    // Read elsewhere: only the item shown is fetched again; another isn't.
    hub.last.handlers.changed({ kind: 'changed', items: ['a', 'elsewhere'] });
    http.expectOne(`${ME}/inbox/counts`).flush(counts(1));
    http.expectOne(`${ME}/inbox/a`).flush(item('a', { readAt: '2026-11-17T09:00:00Z' }));
    await settled();
    expect(inbox.items().find((i) => i.id === 'a')!.readAt).not.toBeNull();

    // Archived elsewhere: it leaves the open items.
    hub.last.handlers.changed({ kind: 'changed', items: ['n'] });
    http.expectOne(`${ME}/inbox/counts`).flush(counts(1));
    http.expectOne(`${ME}/inbox/n`).flush(item('n', { archivedAt: '2026-11-17T09:00:00Z' }));
    await settled();
    expect(inbox.items().map((i) => i.id)).toEqual(['a']);

    hub.last.handlers.reconnected();
    answer(0, [item('a')]);
  });

  it('chooses an action and keeps the item as the API answers it, dropping it from "needs action" once decided', async () => {
    start();
    answer(1, [item('a', { actions: [{ id: 'approve', label: 'Approve' }], actionable: true, correlation: { state: 'open', outcome: null, acknowledgedBy: null, resolvedAt: null } })]);
    const done = inbox.act(inbox.items()[0], 'approve');
    const req = http.expectOne(`${ME}/inbox/a/actions/approve`);
    expect(req.request.method).toBe('POST');
    req.flush(item('a', { actions: [{ id: 'approve', label: 'Approve' }], actionable: true, readAt: 'now',
      interactions: [{ kind: 'action', actionId: 'approve', at: 'now' }] }));
    await done;
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    expect(inbox.items()[0].interactions![0].actionId).toBe('approve');

    inbox.showActionableOnly(true);
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([inbox.items()[0]]);
    // Resolved elsewhere: it isn't actionable any more.
    hub.last.handlers.changed({ kind: 'changed', items: ['a'] });
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.expectOne(`${ME}/inbox/a`).flush(item('a', { actions: [{ id: 'approve', label: 'Approve' }], actionable: true,
      correlation: { state: 'resolved', outcome: 'Approved', acknowledgedBy: null, resolvedAt: 'now' } }));
    await settled();
    expect(inbox.items()).toEqual([]);
  });

  it('a slow answer to an older request never puts older state back (a hub fetch started before the act answered)', async () => {
    start();
    const open = { state: 'open' as const, outcome: null, acknowledgedBy: null, resolvedAt: null };
    const actions = [{ id: 'approve', label: 'Approve' }];
    answer(1, [item('a', { actions, actionable: true, correlation: open })]);
    hub.last.handlers.changed({ kind: 'changed', items: ['a'] });
    http.expectOne(`${ME}/inbox/counts`).flush(counts(1));
    const stale = http.expectOne(`${ME}/inbox/a`); // started first
    const done = inbox.act(inbox.items()[0], 'approve');
    const post = http.expectOne(`${ME}/inbox/a/actions/approve`);
    post.flush(item('a', { actions, actionable: true, correlation: open, interactions: [{ kind: 'action', actionId: 'approve', at: 'now' }] }));
    await done;
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    stale.flush(item('a', { actions, actionable: true, correlation: open }));
    await settled();
    expect(inbox.items()[0].interactions?.[0]?.actionId).toBe('approve');
  });

  it('a refused item stays listed with its refusal under the actionable filter; a hub change or the next load clears it', async () => {
    start();
    const open = { state: 'open' as const, outcome: null, acknowledgedBy: null, resolvedAt: null };
    const actions = [{ id: 'approve', label: 'Approve' }];
    const actionable = (c = open) => item('a', { actions, actionable: true, correlation: c });
    answer(1, [actionable()]);
    inbox.showActionableOnly(true);
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([actionable()]);

    const done = inbox.act(inbox.items()[0], 'approve');
    http.expectOne(`${ME}/inbox/a/actions/approve`).flush({ status: 409, code: 'correlation_closed', detail: 'Already decided.' }, { status: 409, statusText: 'Conflict' });
    await settled();
    // The server's item is closed: it no longer fits "needs action", but its refusal must be seen.
    http.expectOne(`${ME}/inbox/a`).flush(actionable({ ...open, state: 'resolved' as never }));
    await done;
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    expect(inbox.items().map((i) => i.id)).toEqual(['a']);
    expect(inbox.actionErrors().get('a')).toBe('Already decided.');

    // A hub change updates the item but leaves the refusal, and the item stays listed.
    hub.last.handlers.changed({ kind: 'changed', items: ['a'] });
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.expectOne(`${ME}/inbox/a`).flush(actionable({ ...open, state: 'resolved' as never }));
    await settled();
    expect(inbox.items().map((i) => i.id)).toEqual(['a']);
    expect(inbox.actionErrors().get('a')).toBe('Already decided.');

    // The next load no longer lists it: its refusal goes too.
    hub.last.handlers.changed({ kind: 'reset', items: [] });
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([]);
    expect(inbox.items()).toEqual([]);
    expect(inbox.actionErrors().size).toBe(0);
  });

  it('stops: the hub closes and the state clears', () => {
    start();
    answer(1, [item('a')]);
    inbox.stop();
    expect(hub.last.stopped).toBeTrue();
    expect(inbox.items()).toEqual([]);
    expect(inbox.unread()).toBe(0);
  });
});
