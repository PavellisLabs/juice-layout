import { Provider } from '@angular/core';
import { JUICE_ICONS, JuiceIconSet } from '@juice-js/icons';
import { Archive, BadgeCheck, Ban, Bell, BellRing, Check, CheckCheck, ChevronDown, CircleCheck, Link, Mail, MailOpen, OctagonAlert, Plus, Trash2, TriangleAlert, X } from 'lucide';

/** Lucide icons under the Material names the templates use. */
export const NOTIFICATIONS_ICONS: JuiceIconSet = {
  notifications: Bell,
  notifications_active: BellRing,
  done_all: CheckCheck,
  check: Check,
  check_circle: CircleCheck,
  block: Ban,
  mark_email_unread: Mail,
  drafts: MailOpen,
  archive: Archive,
  close: X,
  expand_more: ChevronDown,
  delete: Trash2,
  add: Plus,
  verified: BadgeCheck,
  link: Link,
  warning: TriangleAlert,
  error: OctagonAlert,
};

/** On the components themselves, so they draw whatever icons the host registers. */
export const NOTIFICATIONS_ICON_PROVIDERS: Provider[] = [{ provide: JUICE_ICONS, useValue: NOTIFICATIONS_ICONS, multi: true }];
