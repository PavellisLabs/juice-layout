import { DialogRef } from '@angular/cdk/dialog';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, OnInit, TemplateRef, ViewEncapsulation, afterNextRender, inject,
  input, signal, viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceCount, JuiceDialog, JuiceIconButton, JuiceResponsive, JuiceTooltip } from '@juice-js/ui';
import { TranslatePipe } from '@ngx-translate/core';
import { OAuthService } from 'angular-oauth2-oidc';
import { InboxService } from '../../inbox.service';
import { NOTIFICATIONS_ICON_PROVIDERS } from '../../notifications.icons';
import { InboxPanelComponent } from '../inbox-panel/inbox-panel.component';

let nextPanel = 0;

/** Below the bell, its end edges aligned (the panel opens toward the page); above it when there is no room below. */
const POSITIONS: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
];

/**
 * The bell for a toolbar: the person's unread count on it, and the inbox when clicked. On a desktop or tablet the inbox is a panel
 * under the bell (non-modal: the focus moves into it, Escape or a click outside closes it and the focus returns to the bell); on a
 * phone it is full screen (JuiceDialog), with a close button, and the focus returns to the bell when it closes. It starts the inbox
 * once the person is signed in (and again after a new sign-in), and stops it on sign-out.
 */
@Component({
  selector: 'juice-notification-bell',
  standalone: true,
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, JuiceCount, JuiceIcon, JuiceIconButton, JuiceTooltip, TranslatePipe, InboxPanelComponent],
  providers: NOTIFICATIONS_ICON_PROVIDERS,
  template: `
    <button juiceIconButton type="button" class="juice-bell" cdkOverlayOrigin #origin="cdkOverlayOrigin" #trigger
      data-testid="notification-bell"
      [attr.aria-label]="label('Notifications' | translate, 'unread' | translate)"
      [juiceTooltip]="label('Notifications' | translate, 'unread' | translate)"
      [attr.aria-haspopup]="responsive.mobile() ? 'dialog' : 'true'"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="open() ? panelId : null"
      (click)="toggle()">
      <juice-icon [name]="inbox.unread() ? 'notifications_active' : 'notifications'" [size]="20" />
      <juice-count class="juice-count--corner" [value]="inbox.unread()" />
    </button>
    <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="open() && !responsive.mobile()"
      [cdkConnectedOverlayPositions]="positions" [cdkConnectedOverlayViewportMargin]="8" cdkConnectedOverlayPanelClass="juice-inbox-popover"
      [cdkConnectedOverlayUsePopover]="'inline'"
      (overlayOutsideClick)="onOutside($event)" (overlayKeydown)="onKeydown($event)" (detach)="open.set(false)">
      <div class="juice-inbox-popover__surface" [id]="panelId" role="region" [attr.aria-label]="'Notifications' | translate" tabindex="-1" #surface>
        <juice-inbox-panel [followLinks]="followLinks()" />
      </div>
    </ng-template>
    <ng-template #fullscreen>
      <div class="juice-inbox-fullscreen" [id]="panelId">
        <juice-inbox-panel [followLinks]="followLinks()" closable (closed)="close()" />
      </div>
    </ng-template>
  `,
  // The panel renders in an overlay next to the bell, so its surface is styled here, unscoped.
  styles: `
    juice-notification-bell { display: inline-flex; }
    .juice-inbox-popover__surface {
      border: 1px solid var(--juice-color-border);
      border-radius: var(--juice-radius-lg);
      background: var(--juice-color-surface-raised);
      color: var(--juice-color-text);
      box-shadow: var(--juice-shadow-3);
      overflow: hidden;
    }
    .juice-inbox-popover__surface:focus { outline: none; }
    .juice-inbox-fullscreen { height: 100%; background: var(--juice-color-surface); color: var(--juice-color-text); }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationBellComponent implements OnInit {
  readonly inbox = inject(InboxService);
  protected readonly responsive = inject(JuiceResponsive);
  private readonly dialog = inject(JuiceDialog);
  private readonly oauth = inject(OAuthService, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  /** Whether opening an item follows its link. */
  readonly followLinks = input(true);

  protected readonly open = signal(false);
  protected readonly panelId = `juice-inbox-${nextPanel++}`;
  protected readonly positions = POSITIONS;
  // read: the element (the bare reference would be the JuiceIconButton component on it).
  private readonly trigger = viewChild.required('trigger', { read: ElementRef<HTMLButtonElement> });
  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
  private readonly fullscreen = viewChild.required<TemplateRef<unknown>>('fullscreen');
  private dialogRef: DialogRef<unknown> | null = null;

  badge(): string {
    const unread = this.inbox.unread();
    return unread > 99 ? '99+' : String(unread);
  }

  /**
   * The button's name: "Notifications", and with unread items the count too ("Notifications 3 unread"). The count is drawn on the
   * button but hidden from screen readers, so the name carries it (and contains the visible text: WCAG 2.5.3).
   */
  label(notifications: string, unread: string): string {
    return this.inbox.unread() ? `${notifications} ${this.badge()} ${unread}` : notifications;
  }

  toggle(): void {
    if (this.open()) this.close();
    else this.show();
  }

  show(): void {
    this.inbox.start();
    this.open.set(true);
    if (this.responsive.mobile()) {
      this.dialogRef = this.dialog.open(this.fullscreen(), { size: 'lg', mobile: 'fullscreen', ariaLabel: this.trigger().nativeElement.getAttribute('aria-label') ?? undefined, restoreFocus: true });
      this.dialogRef.closed.subscribe(() => {
        this.dialogRef = null;
        this.open.set(false);
      });
      return;
    }
    // Non-modal: move the focus into the panel so the keyboard continues there; Tab leaves it as from any region.
    afterNextRender({ write: () => this.surface()?.nativeElement.focus() }, { injector: this.injector });
  }

  close(returnFocus = true): void {
    if (this.dialogRef) {
      this.dialogRef.close();
      return;
    }
    if (!this.open()) return;
    this.open.set(false);
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  }

  protected onOutside(event: MouseEvent): void {
    // A click on the bell toggles; any other click outside closes, leaving the focus where it went.
    if (this.trigger().nativeElement.contains(event.target as Node)) return;
    this.close(false);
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
