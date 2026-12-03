import { Provider } from '@angular/core';
import { JUICE_ICONS, JuiceIconSet } from '@juice-js/icons';
import { Archive, Ban, Bell, BellRing, Check, CheckCheck, CircleCheck, Mail, MailOpen, X } from 'lucide';

/** The icons the bell and the inbox draw, under the Material names they had. */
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
};

/**
 * Registers them on the component itself, so the bell and the inbox draw their icons whatever the host registers (an element-level
 * multi provider replaces the app's sets below this component, which only draws its own icons).
 */
export const NOTIFICATIONS_ICON_PROVIDERS: Provider[] = [{ provide: JUICE_ICONS, useValue: NOTIFICATIONS_ICONS, multi: true }];
