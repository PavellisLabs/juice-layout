import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, booleanAttribute, inject, input, output } from '@angular/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceBadge, JuiceButton, JuiceIconButton, JuiceProgress, JuiceSegment, JuiceSegmented, JuiceSpinner, JuiceSwitch, JuiceTooltip, JuiceVisuallyHidden } from '@juice-js/ui';
import { TranslatePipe } from '@ngx-translate/core';
import { InboxService } from '../../inbox.service';
import { InboxItem, canAcknowledge, canAct, chosenAction } from '../../models';
import { NOTIFICATIONS_ICON_PROVIDERS } from '../../notifications.icons';

let nextTitle = 0;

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
