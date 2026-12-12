import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, afterEveryRender, booleanAttribute, computed, effect, inject, input,
  output, signal, untracked, viewChild,
} from '@angular/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceBadge, JuiceButton, JuiceIconButton, JuiceProgress, JuiceSegment, JuiceSegmented, JuiceSpinner, JuiceSwitch, JuiceTooltip, JuiceVisuallyHidden } from '@juice-js/ui';
import { TranslatePipe } from '@ngx-translate/core';
import { InboxService } from '../../inbox.service';
import { InboxItem, canAcknowledge, canAct, chosenAction } from '../../models';
import { NOTIFICATIONS_ICON_PROVIDERS } from '../../notifications.icons';

let nextTitle = 0;
/** Room kept for More beside the row before it shows ("More (12)" and its chevron): corrected once it does. */
const MORE_RESERVE_REM = 7.5;

/** The person's inbox. Opening an item reads it and follows its link unless `followLinks` is false (then handle `opened`). */
@Component({
  selector: 'juice-inbox-panel',
  standalone: true,
  imports: [DatePipe, JuiceBadge, JuiceButton, JuiceIconButton, JuiceIcon, JuiceProgress, JuiceSegment, JuiceSegmented, JuiceSpinner, JuiceSwitch, JuiceTooltip, JuiceVisuallyHidden, TranslatePipe],
  providers: NOTIFICATIONS_ICON_PROVIDERS,
  templateUrl: './inbox-panel.component.html',
  styleUrl: './inbox-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InboxPanelComponent {
  readonly inbox = inject(InboxService);

  readonly followLinks = input(true);
  readonly opened = output<InboxItem>();
  /** A close button in the header, and the panel fills its container (the bell's drawer, full screen on a phone). */
  readonly closable = input(false, { transform: booleanAttribute });
  readonly closed = output<void>();

  protected readonly titleId = `juice-inbox-title-${nextTitle++}`;
  /** A segment needs a string; the inbox's "all" group is null. */
  protected readonly ALL = '';
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  /** Closed with Escape or a pick: focus goes back to More (or the row's choice) once the row is measured again. */
  private refocus = false;
  /** The fit last settled: no measuring until the next measure(). */
  private checked?: number;

  /** All (its name is translated in the template), then the inbox's groups. */
  private readonly groups = computed(() => [
    { key: this.ALL, name: '', unread: this.inbox.unread() },
    ...(this.inbox.counts()?.groups ?? []).map((g) => ({ key: g.key, name: g.name, unread: g.unread })),
  ]);
  /** How many groups the row holds (All always); null while every group is on the row to be measured. */
  private readonly fit = signal<number | null>(null);
  protected readonly shown = computed(() => this.groups().slice(0, this.fit() ?? undefined));
  protected readonly more = computed(() => (this.fit() === null ? [] : this.groups().slice(this.fit()!)));
  /** The chosen group when it is in More: the button shows it, so the choice is always in sight. */
  protected readonly hiddenChoice = computed(() => this.more().find((g) => g.key === (this.inbox.group() ?? this.ALL)) ?? null);
  protected readonly menuOpen = signal(false);
  protected readonly menuId = `juice-inbox-more-${nextTitle}`;

  constructor() {
    // Measured again, every group on the row, when the groups, their counts or the choice change (the More label with them), and when
    // the bar's width does. Not while the menu is open (measuring takes More away): when it closes.
    effect(() => {
      this.groups();
      this.inbox.group();
      if (!this.menuOpen()) untracked(() => this.measure());
    });
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      let width = -1;
      const resized = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width === width) return;
        width = entry.contentRect.width;
        if (!this.menuOpen()) this.measure();
      });
      resized.observe(this.bar().nativeElement);
      this.destroyRef.onDestroy(() => resized.disconnect());
    });
    // After every render, not an effect on fit: an effect runs again before the view shows the new fit, and would measure the old row.
    // Only while a measure is pending, and once the view shows the fit it is checking.
    afterEveryRender(() => {
      const fit = this.fit();
      const bar = this.bar().nativeElement;
      if (fit === this.checked || bar.querySelectorAll('[juiceSegment]').length !== this.shown().length) return;
      const box = bar.getBoundingClientRect();
      const rtl = getComputedStyle(bar).direction === 'rtl';
      // How far an element ends from the bar's start.
      const end = (el: Element) => { const r = el.getBoundingClientRect(); return rtl ? box.right - r.left : r.right - box.left; };
      if (fit === null) {
        // The segments, not the control: capped at the bar's width, it lets them run past its end. Its padding is the same at both ends.
        const segments = [...bar.querySelectorAll('[juiceSegment]')];
        if (!segments.length) return;
        const start = (el: Element) => end(el) - el.getBoundingClientRect().width;
        const tail = start(segments[0]);
        if (end(segments[segments.length - 1]) + tail <= box.width + 0.5) { this.settle(segments.length); return; }
        // Room for More beside the row: an estimate, corrected below once it shows.
        const reserve = MORE_RESERVE_REM * parseFloat(getComputedStyle(bar).fontSize);
        let n = segments.length - 1;
        while (n > 1 && end(segments[n - 1]) + tail + reserve > box.width) n--;
        this.fit.set(n);
      } else {
        // More, with its label, still past the bar's end: one group fewer on the row.
        const last = bar.querySelector<HTMLElement>('.inbox-more-button');
        if (last && fit > 1 && end(last) > box.width + 0.5) this.fit.set(fit - 1);
        else this.settle(fit);
      }
    });
  }

  /** Every group back on the row, to be measured. */
  private measure(): void {
    this.checked = undefined;
    this.fit.set(null);
  }

  /** The row holds `fit` groups: measuring is done, and the focus goes back where a closed menu leaves it. */
  private settle(fit: number): void {
    this.checked = fit;
    this.fit.set(fit);
    if (!this.refocus) return;
    this.refocus = false;
    const bar = this.bar().nativeElement;
    (bar.querySelector<HTMLElement>('.inbox-more-button') ?? bar.querySelector<HTMLElement>('[aria-checked="true"]'))?.focus();
  }

  protected toggleMenu(): void {
    if (this.menuOpen()) this.closeMenu(true);
    else this.openMenu('checked');
  }

  /** Arrow down or up on More opens the menu on its first or last group. */
  protected onMoreKey(e: KeyboardEvent): void {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    this.openMenu(e.key === 'ArrowDown' ? 'first' : 'last');
  }

  /** In the menu: the arrows move (and wrap), Home and End jump, Escape closes it back to More, Tab closes it. Enter and Space click. */
  protected onMenuKey(e: KeyboardEvent): void {
    const items = this.menuItems();
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => { e.preventDefault(); items[(i + items.length) % items.length]?.focus(); };
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(items.length - 1);
    else if (e.key === 'Escape') {
      // Not the drawer's Escape too: only the menu closes.
      e.preventDefault();
      e.stopPropagation();
      this.closeMenu(true);
    } else if (e.key === 'Tab') this.closeMenu(false);
  }

  /** Focus leaving the menu and its button (a click elsewhere, Tab) closes it. */
  protected onMoreFocusOut(e: FocusEvent): void {
    const to = e.relatedTarget as Node | null;
    if (!to || !(e.currentTarget as HTMLElement).contains(to)) this.closeMenu(false);
  }

  protected pick(key: string): void {
    this.inbox.showGroup(key === this.ALL ? null : key);
    this.closeMenu(true);
  }

  private openMenu(focus: 'checked' | 'first' | 'last'): void {
    this.menuOpen.set(true);
    afterNextRender(() => {
      const items = this.menuItems();
      const checked = items.find((i) => i.getAttribute('aria-checked') === 'true');
      (focus === 'last' ? items[items.length - 1] : focus === 'checked' ? checked ?? items[0] : items[0])?.focus();
    }, { injector: this.injector });
  }

  private closeMenu(refocus: boolean): void {
    if (!this.menuOpen()) return;
    // Closing measures the row again (a pick may bring its group onto it): the fitting above refocuses, once it settles.
    this.refocus = refocus;
    this.menuOpen.set(false);
  }

  private menuItems(): HTMLElement[] {
    return [...this.bar().nativeElement.querySelectorAll<HTMLElement>('[role="menuitemradio"]')];
  }

  /** The button disables once nothing is unread: focus moves to the heading rather than falling out of the dialog. */
  protected readAll(): void {
    void this.inbox.readAll();
    this.title().nativeElement.focus();
  }

  open(item: InboxItem): void {
    void this.inbox.markRead(item);
    this.opened.emit(item);
    if (this.followLinks() && item.url && /^https?:\/\//i.test(item.url)) {
      window.location.assign(item.url);
    }
  }

  toggleRead(item: InboxItem, event: Event): void {
    event.stopPropagation();
    void this.inbox.markRead(item, !item.readAt);
  }

  archive(item: InboxItem, event: Event): void {
    event.stopPropagation();
    void this.inbox.archive(item);
  }

  act(item: InboxItem, actionId: string, event: Event): void {
    event.stopPropagation();
    void this.inbox.act(item, actionId);
  }

  acknowledge(item: InboxItem, event: Event): void {
    event.stopPropagation();
    void this.inbox.acknowledge(item);
  }

  /** Settled: its correlation is resolved or cancelled. Shown quieter than an open item, read or not. */
  settled(item: InboxItem): boolean {
    return item.correlation?.state === 'resolved' || item.correlation?.state === 'cancelled';
  }

  /** How long ago, narrow ("5m ago", "yesterday"), in the page's language; the exact time is the element's title. */
  ago(at: string, now = Date.now()): string {
    const seconds = Math.round((new Date(at).getTime() - now) / 1000);
    if (Number.isNaN(seconds)) {
      return '';
    }
    if (seconds > -60) {
      return this.relative.format(0, 'second');
    }
    for (const [unit, size] of InboxPanelComponent.units) {
      if (-seconds >= size) {
        return this.relative.format(Math.round(seconds / size), unit);
      }
    }
    return '';
  }

  private static readonly units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 365 * 86400], ['month', 30 * 86400], ['week', 7 * 86400], ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  private readonly relative = new Intl.RelativeTimeFormat(document.documentElement.lang || navigator.language || undefined,
    { numeric: 'auto', style: 'narrow' });

  readonly canAct = canAct;
  readonly canAcknowledge = canAcknowledge;
  readonly chosen = chosenAction;
}
