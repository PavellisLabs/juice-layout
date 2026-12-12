import { TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { InboxService } from '../../inbox.service';
import { InboxItem } from '../../models';
import { NOTIFICATIONS_CONFIG } from '../../notifications.config';
import { API, FakeHub, ME, TENANT, counts, item, jwt, providers } from '../../testing.spec-helpers';
import { InboxPanelComponent } from './inbox-panel.component';

describe('InboxPanelComponent', () => {
  it('shows the groups with their unread counts and the items, and opening one reads it', async () => {
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(InboxService).start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(1, [['approval', 1], ['general', 0]]));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([item('a', { actions: [{ id: 'approve', label: 'Approve' }], actionable: true }), item('b', { readAt: 'x' })]);

    const fixture = TestBed.createComponent(InboxPanelComponent);
    fixture.componentRef.setInput('followLinks', false);
    const opened: InboxItem[] = [];
    fixture.componentInstance.opened.subscribe((i) => opened.push(i));
    fixture.detectChanges();
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;

    expect(Array.from(element.querySelectorAll('[juiceSegment]')).map((t) => t.textContent!.replace(/\s+/g, ' ').trim()))
      .toEqual(['All 1', 'Approval 1', 'General 0']); // every group shows its count, none too
    const rows = element.querySelectorAll('.inbox-item');
    expect(rows.length).toBe(2);
    expect(rows[0].classList).toContain('unread');
    expect(rows[1].classList).not.toContain('unread');
    expect(rows[0].querySelector('.inbox-item-action')!.textContent).toContain('Approve');

    (rows[0].querySelector('.inbox-item-open') as HTMLButtonElement).click();
    expect(opened.map((i) => i.id)).toEqual(['a']);
    http.expectOne(`${ME}/inbox/a/read`).flush(item('a', { readAt: 'now' }));
    await fixture.whenStable();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.verify();
  });

  it('shows the person\'s choice as chosen, a closed correlation as its outcome, and times relative', async () => {
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(InboxService).start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    const actions = [{ id: 'approve', label: 'Approve' }, { id: 'reject', label: 'Reject' }];
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([
      item('a', { actions, actionable: true, correlation: { state: 'open', outcome: null, acknowledgedBy: null, resolvedAt: null }, interactions: [{ kind: 'action', actionId: 'approve', at: 'x' }] }),
      item('b', { actions, actionable: true, correlation: { state: 'resolved', outcome: 'Approved', acknowledgedBy: null, resolvedAt: 'x' } }),
    ]);

    const fixture = TestBed.createComponent(InboxPanelComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('.inbox-item');

    // Chosen: a mark, not a button; the other action can still be chosen.
    expect(rows[0].querySelector('.inbox-item-chosen')!.textContent).toContain('Approve');
    expect(Array.from(rows[0].querySelectorAll('.inbox-item-action')).map((b) => b.textContent!.trim())).toEqual(['Reject']);
    // Closed: the outcome, no buttons.
    expect(rows[1].querySelector('.inbox-item-outcome')!.textContent).toContain('Approved');
    expect(rows[1].querySelector('.inbox-item-action')).toBeNull();

    const ago = fixture.componentInstance.ago.bind(fixture.componentInstance);
    const now = Date.parse('2026-11-20T10:00:00Z');
    expect(ago('2026-11-20T09:59:30Z', now)).toBe(new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(0, 'second'));
    expect(ago('2026-11-20T09:55:00Z', now)).toMatch(/5/);
    expect(ago('2026-11-19T08:00:00Z', now)).not.toBe('');
  });

  it('group bar: with enough items to reach the max-height, a click on each group leaves its labels visible (the bar keeps its height, scrollTop 0)', async () => {
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    const inbox = TestBed.inject(InboxService);
    inbox.start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(3, [['approval', 1], ['alerts', 1], ['general', 1]]));
    const many = Array.from({ length: 40 }, (_, i) => item(`i${i}`, { title: `Item ${i}`, body: 'A line of body text. '.repeat(8) }));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush(many);

    const fixture = TestBed.createComponent(InboxPanelComponent);
    document.body.appendChild(fixture.nativeElement);
    try {
      fixture.detectChanges();
      await fixture.whenStable();
      const element: HTMLElement = fixture.nativeElement;
      const bar = element.querySelector('.inbox-groups') as HTMLElement;
      const items = element.querySelector('.inbox-items') as HTMLElement;
      const panel = element.querySelector('.inbox') as HTMLElement;
      // The panel is at its max-height: the items scroll, nothing else shrinks.
      expect(items.scrollHeight).toBeGreaterThan(items.clientHeight);
      expect(panel.getBoundingClientRect().height).toBeLessThanOrEqual(Math.min(600, innerHeight * 0.8) + 1);

      // Wait for the fit: how many groups stay on the row depends on the font's widths (CI's Linux fonts are wider).
      const settle = async () => { for (let i = 0; i < 5; i++) { fixture.detectChanges(); await fixture.whenStable(); } };
      await settle();
      const row = () => Array.from(element.querySelectorAll<HTMLButtonElement>('.inbox-groups [juiceSegment]'));
      const more = () => element.querySelector<HTMLButtonElement>('[data-testid="inbox-groups-more"]');
      const groupBar = element.querySelector('.inbox-groups-bar') as HTMLElement;
      for (let i = 0; i < 4; i++) {
        // Each group where it is: on the row, or in More.
        const onRow = row();
        if (i < onRow.length) {
          onRow[i].click();
        } else {
          more()!.click();
          await settle();
          element.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')[i - onRow.length].click();
        }
        fixture.detectChanges();
        // Whichever group was asked for, the service reloads the items: answer it so the list is as full as before.
        http.match((r) => r.url === `${ME}/inbox`).forEach((r) => r.flush(many));
        await settle();
        // The choice stays in sight, whole: its segment, or More naming it.
        const chosen = element.querySelector<HTMLElement>('.inbox-groups [aria-checked="true"]') ?? more()!;
        const tallest = Math.max(...row().map((t) => t.offsetHeight));
        expect(bar.clientHeight).withContext(`bar height after group ${i}`).toBeGreaterThanOrEqual(tallest);
        expect(bar.scrollTop).withContext('bar scrollTop').toBe(0);
        const b = groupBar.getBoundingClientRect();
        const l = chosen.getBoundingClientRect();
        expect(l.height).withContext(`group ${i} shown`).toBeGreaterThan(0);
        expect(l.top).withContext('label top').toBeGreaterThanOrEqual(b.top - 1);
        expect(l.bottom).withContext('label bottom').toBeLessThanOrEqual(b.bottom + 1);
      }
    } finally {
      fixture.nativeElement.remove();
    }
  });

  const OPEN = { state: 'open' as const, outcome: null, acknowledgedBy: null, resolvedAt: null };
  const ACTIONS = [{ id: 'approve', label: 'Approve' }, { id: 'reject', label: 'Reject' }];

  it('a first load shows the spinner; a reload above listed items keeps the thin bar', async () => {
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    const inbox = TestBed.inject(InboxService);
    inbox.start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    const fixture = TestBed.createComponent(InboxPanelComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('juice-spinner.inbox-spinner')).not.toBeNull();
    expect(element.querySelector('juice-progress')).toBeNull();

    http.expectOne((r) => r.url === `${ME}/inbox`).flush([item('a')]);
    inbox.reload();
    fixture.detectChanges();
    expect(element.querySelector('juice-progress.inbox-progress')).not.toBeNull();
    expect(element.querySelector('juice-spinner')).toBeNull();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([item('a')]);
    http.verify();
  });

  async function setup(page: InboxItem[], acknowledge?: boolean) {
    const token = jwt({ platform_tenant: TENANT });
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), token), provideNoopAnimations(),
        ...(acknowledge === undefined ? [] : [{ provide: NOTIFICATIONS_CONFIG, useValue: { apiUrl: API, accessToken: () => token, pageSize: 10, acknowledge } }])],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(InboxService).start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush(page);
    const fixture = TestBed.createComponent(InboxPanelComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    return { http, fixture, element: fixture.nativeElement as HTMLElement };
  }

  const actionable = (id: string) => item(id, { actions: ACTIONS, actionable: true, correlation: OPEN });

  it('act: a 403 problem shows its detail under that item only, the list error stays null, other items keep their buttons', async () => {
    const { http, fixture, element } = await setup([actionable('a'), actionable('b')]);
    (element.querySelectorAll('.inbox-item')[0].querySelector('.inbox-item-action') as HTMLButtonElement).click();
    http.expectOne(`${ME}/inbox/a/actions/approve`).flush({ status: 403, code: 'forbidden', detail: 'Needs a second admin.' }, { status: 403, statusText: 'Forbidden' });
    await new Promise((r) => setTimeout(r));
    http.expectOne(`${ME}/inbox/a`).flush(actionable('a'));
    await new Promise((r) => setTimeout(r));
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    await new Promise((r) => setTimeout(r));
    fixture.detectChanges();
    const rows = element.querySelectorAll('.inbox-item');
    expect(rows[0].querySelector('.inbox-item-error')!.textContent).toContain('Needs a second admin.');
    expect(rows[1].querySelector('.inbox-item-error')).toBeNull();
    expect(element.querySelector('.inbox-error')).toBeNull();
    expect(TestBed.inject(InboxService).error()).toBeNull();
    expect(rows[1].querySelectorAll('.inbox-item-action').length).toBe(2);
    expect((rows[0].querySelector('.inbox-item-action') as HTMLButtonElement).disabled).toBeFalse();
    http.verify();
  });

  it('act: the item\'s buttons are disabled while pending; a double click posts once', async () => {
    const { http, fixture, element } = await setup([actionable('a')]);
    const button = element.querySelector('.inbox-item-action') as HTMLButtonElement;
    button.click();
    button.click();
    fixture.detectChanges();
    expect(Array.from(element.querySelectorAll<HTMLButtonElement>('.inbox-item-action')).every((b) => b.disabled)).toBeTrue();
    http.expectOne(`${ME}/inbox/a/actions/approve`).flush(item('a', { actions: ACTIONS, actionable: true, correlation: OPEN,
      interactions: [{ kind: 'action', actionId: 'approve', at: 'x' }] }));
    await new Promise((r) => setTimeout(r));
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    http.verify();
  });

  it('act: a detail with <script>&"\' renders as text; a 0 status shows the generic sentence', async () => {
    const { http, fixture, element } = await setup([actionable('a')]);
    const click = () => (element.querySelector('.inbox-item-action') as HTMLButtonElement).click();
    const settle = async () => {
      await new Promise((r) => setTimeout(r));
      http.expectOne(`${ME}/inbox/a`).flush(actionable('a'));
      await new Promise((r) => setTimeout(r));
      http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
      await new Promise((r) => setTimeout(r));
      fixture.detectChanges();
    };
    const nasty = '<script>alert(1)</script>&"\'';
    click();
    http.expectOne(`${ME}/inbox/a/actions/approve`).flush({ status: 409, code: 'x', detail: nasty }, { status: 409, statusText: 'Conflict' });
    await settle();
    const error = element.querySelector('.inbox-item-error')!;
    expect(error.textContent).toContain(nasty);
    expect(error.querySelector('script')).toBeNull();

    click();
    http.expectOne(`${ME}/inbox/a/actions/approve`).error(new ProgressEvent('error'), { status: 0 });
    await settle();
    expect(element.querySelector('.inbox-item-error')!.textContent).toContain('That didn\'t work. Try again.');
    http.verify();
  });

  it('acknowledge: hidden by default; with acknowledge:true only on open, correlated items without actions; gone after I acknowledged', async () => {
    const mine = [{ kind: 'acknowledged' as const, actionId: null, at: 'x' }];
    const page = [item('a', { correlation: OPEN }), actionable('b'), item('c'), item('d', { correlation: { ...OPEN, state: 'resolved' } }),
      item('e', { correlation: OPEN, interactions: mine })];
    const off = await setup(page);
    expect(off.element.querySelector('.inbox-item-acknowledge')).toBeNull();
    TestBed.resetTestingModule();

    const { http, fixture, element } = await setup(page, true);
    const rows = element.querySelectorAll('.inbox-item');
    expect(Array.from(rows).map((r) => !!r.querySelector('.inbox-item-acknowledge'))).toEqual([true, false, false, false, false]);
    (rows[0].querySelector('.inbox-item-acknowledge') as HTMLButtonElement).click();
    http.expectOne(`${ME}/inbox/a/acknowledge`).flush(item('a', { correlation: { ...OPEN, state: 'acknowledged' }, interactions: mine }));
    await new Promise((r) => setTimeout(r));
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0));
    fixture.detectChanges();
    expect(element.querySelector('.inbox-item-acknowledge')).toBeNull();
    http.verify();
  });

  it('groups wider than the panel: one row and a More menu with the rest, the chosen group always in sight', async () => {
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    const inbox = TestBed.inject(InboxService);
    inbox.start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(0, ['approvals', 'deployments', 'releases', 'security', 'system', 'billing', 'compliance', 'incidents', 'maintenance'].map((g) => [g, 0])));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([]);

    const fixture = TestBed.createComponent(InboxPanelComponent);
    const host: HTMLElement = fixture.nativeElement;
    host.style.width = '220px';
    document.body.appendChild(host);
    fixture.detectChanges();
    await fixture.whenStable();
    // A pass per fit the row tries (measure, then check More): the fixture runs change detection by hand.
    const settle = async () => { for (let i = 0; i < 5; i++) { fixture.detectChanges(); await fixture.whenStable(); } };
    await settle();
    const bar = host.querySelector<HTMLElement>('.inbox-groups-bar')!;
    const row = () => Array.from(bar.querySelectorAll('[juiceSegment]')).map((s) => s.textContent!.replace(/\s+/g, ' ').trim());
    const more = () => bar.querySelector<HTMLButtonElement>('[data-testid="inbox-groups-more"]')!;
    const items = () => Array.from(bar.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
    const end = (el: Element) => el.getBoundingClientRect().right;

    // Some groups on the row (All first), the rest behind More, which ends inside the bar: no scrolling.
    expect(row().length).toBeGreaterThan(0);
    expect(row().length).toBeLessThan(10);
    expect(row()[0]).toBe('All 0');
    expect(more().textContent).toContain(`More (${10 - row().length})`);
    expect(end(more())).toBeLessThanOrEqual(end(bar) + 0.5);
    expect(more().getAttribute('aria-haspopup')).toBe('menu');
    expect(more().getAttribute('aria-expanded')).toBe('false');

    // Arrow down opens the menu on its first group; the arrows move and wrap; Escape closes it back to More, not the drawer.
    more().focus();
    more().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await settle();
    expect(more().getAttribute('aria-expanded')).toBe('true');
    expect(items().length).toBe(10 - row().length);
    expect(document.activeElement).toBe(items()[0]);
    items()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe(items()[items().length - 1]);
    // A press never moves the focus out of the menu (WebKit would blur it and close the menu before the pick).
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    items()[0].dispatchEvent(press);
    expect(press.defaultPrevented).toBe(true);
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    items()[items().length - 1].dispatchEvent(escape);
    expect(escape.defaultPrevented).toBe(true);
    await settle();
    expect(items().length).toBe(0);
    expect(document.activeElement).toBe(more());

    // A group picked from More: More shows it with its count, and keeps the focus.
    more().click();
    await settle();
    items().at(-1)!.click();
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([]);
    await settle();
    expect(more().textContent).toContain('Maintenance 0');
    expect(more().getAttribute('aria-label')).toContain('Maintenance');
    expect(more().classList).toContain('inbox-more-button--chosen');
    expect(document.activeElement).toBe(more());
    expect(end(more())).toBeLessThanOrEqual(end(bar) + 0.5);

    // Back to All on the row: More reads "More" again.
    inbox.showGroup(null);
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([]);
    await settle();
    expect(more().textContent).toContain('More (');
    expect(more().classList).not.toContain('inbox-more-button--chosen');
    host.remove();
  });

  it('"Mark all as read" moves focus to the heading, as the button disables; a settled critical item keeps its edge, its badge goes neutral', async () => {
    TestBed.configureTestingModule({
      imports: [InboxPanelComponent],
      providers: [...providers(new FakeHub(), jwt({ platform_tenant: TENANT })), provideNoopAnimations()],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(InboxService).start();
    http.expectOne(`${ME}/inbox/counts`).flush(counts(2));
    http.expectOne((r) => r.url === `${ME}/inbox`).flush([
      item('a', { priority: 'critical' }),
      item('b', { priority: 'high' }),
      item('c', { priority: 'critical', correlation: { state: 'resolved', outcome: 'Recovered', acknowledgedBy: null, resolvedAt: 'x' } }),
    ]);

    const fixture = TestBed.createComponent(InboxPanelComponent);
    const host: HTMLElement = fixture.nativeElement;
    document.body.appendChild(host);
    fixture.detectChanges();
    await fixture.whenStable();
    const [critical, high, settled] = Array.from(host.querySelectorAll('.inbox-item'));
    expect(critical.classList).toContain('urgent');
    expect(critical.querySelector('juice-badge')!.getAttribute('data-tone')).toBe('bad');
    expect(high.classList).not.toContain('urgent'); // the red edge is critical's; high shows its amber badge only
    expect(high.querySelector('juice-badge')!.getAttribute('data-tone')).toBe('warn');
    expect(settled.querySelector('juice-badge')!.getAttribute('data-tone')).toBe('neutral');

    const button = host.querySelector<HTMLButtonElement>('.inbox-read-all')!;
    button.focus();
    button.click();
    expect(document.activeElement).toBe(host.querySelector('.inbox-title'));
    http.expectOne((r) => r.url === `${ME}/inbox/read-all`).flush({ marked: 2 });
    host.remove();
  });
});
