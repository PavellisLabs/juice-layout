import { DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit, TemplateRef, ViewEncapsulation, effect, inject, input, signal, untracked, viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { JuiceIcon } from '@juice-js/icons';
import { NavigationStart, Router } from '@angular/router';
import { JuiceCount, JuiceDialog, JuiceIconButton, JuiceResponsive } from '@juice-js/ui';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { filter } from 'rxjs/operators';
import { OAuthService } from 'angular-oauth2-oidc';
import { InboxService } from '../../inbox.service';
import { NOTIFICATIONS_ICON_PROVIDERS } from '../../notifications.icons';
import { InboxPanelComponent } from '../inbox-panel/inbox-panel.component';

let nextPanel = 0;

/**
 * The toolbar bell: the unread count, and the inbox as a modal drawer at the end edge under the header (full screen on a phone). It
 * starts the inbox on sign-in and stops it on sign-out.
 */
@Component({
  selector: 'juice-notification-bell',
  standalone: true,
  imports: [JuiceCount, JuiceIcon, JuiceIconButton, TranslatePipe, InboxPanelComponent],
  providers: NOTIFICATIONS_ICON_PROVIDERS,
  template: `
    <button juiceIconButton type="button" class="juice-bell" #trigger
      data-testid="notification-bell"
      [attr.aria-label]="label('Notifications' | translate, 'unread' | translate)"
      [attr.title]="label('Notifications' | translate, 'unread' | translate)"
      aria-haspopup="dialog"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="open() ? panelId : null"
      (click)="toggle()">
      <juice-icon [name]="inbox.unread() ? 'notifications_active' : 'notifications'" [size]="20" />
      <juice-count class="juice-count--corner" [value]="inbox.unread()" />
    </button>
    <ng-template #drawer>
      <juice-inbox-panel class="juice-inbox-drawer" [id]="panelId" [followLinks]="followLinks()" closable (closed)="close()" />
    </ng-template>
  `,
  styles: `
    juice-notification-bell { display: inline-flex; }
    .juice-inbox-drawer { height: 100%; }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationBellComponent implements OnInit {
  readonly inbox = inject(InboxService);
  private readonly responsive = inject(JuiceResponsive);
  private readonly dialog = inject(JuiceDialog);
  private readonly translate = inject(TranslateService);
  private readonly oauth = inject(OAuthService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);

  readonly followLinks = input(true);

  protected readonly open = signal(false);
  protected readonly panelId = `juice-inbox-${nextPanel++}`;
  // read: else the reference is the JuiceIconButton component.
  private readonly trigger = viewChild.required('trigger', { read: ElementRef<HTMLButtonElement> });
  private readonly drawer = viewChild.required<TemplateRef<unknown>>('drawer');
  private dialogRef: DialogRef<unknown> | null = null;

  badge(): string {
    const unread = this.inbox.unread();
    return unread > 99 ? '99+' : String(unread);
  }

  /** The count is aria-hidden, so the name carries it as drawn (WCAG 2.5.3). */
  label(notifications: string, unread: string): string {
    return this.inbox.unread() ? `${notifications} ${this.badge()} ${unread}` : notifications;
  }

  constructor() {
    // The form is fixed when it opens: crossing the phone breakpoint while open closes it, rather than leave a drawer on a phone.
    effect(() => {
      this.responsive.mobile();
      untracked(() => this.close());
    });
    inject(Router, { optional: true })?.events.pipe(filter((e) => e instanceof NavigationStart), takeUntilDestroyed())
      .subscribe(() => this.close(false));
  }

  toggle(): void {
    if (this.open()) this.close();
    else this.show();
  }

  show(): void {
    this.inbox.start();
    this.open.set(true);
    // The CDK dialog brings role=dialog, the focus trap, Escape, the scrim click and the focus back to the bell.
    const ref = this.dialog.open(this.drawer(), {
      placement: 'end', mobile: 'fullscreen', ariaLabel: this.translate.instant('Notifications'), autoFocus: 'first-heading', restoreFocus: this.trigger().nativeElement,
    });
    this.dialogRef = ref;
    ref.closed.subscribe(() => {
      if (this.dialogRef === ref) {
        this.dialogRef = null;
        this.open.set(false);
      }
    });
  }

  /** Closes the inbox; `returnFocus` false (a navigation, a sign-out) leaves the focus where the page puts it. */
  close(returnFocus = true): void {
    const ref = this.dialogRef;
    if (!ref) return;
    if (!returnFocus) ref.config.restoreFocus = false;
    ref.close();
  }

  ngOnInit(): void {
    this.inbox.start();
    this.oauth?.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event.type === 'token_received') {
        this.inbox.start();
      } else if (event.type === 'logout' || event.type === 'session_terminated') {
        this.inbox.stop();
        this.close(false);
      }
    });
    this.destroyRef.onDestroy(() => this.dialogRef?.close());
  }
}
