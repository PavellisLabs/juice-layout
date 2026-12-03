import { DialogRef } from '@angular/cdk/dialog';
import { CdkConnectedOverlay, CdkOverlayOrigin, ConnectedPosition } from '@angular/cdk/overlay';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, OnInit, TemplateRef, ViewEncapsulation, afterNextRender, computed,
  effect, inject, input, signal, untracked, viewChild,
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

const POSITIONS: ConnectedPosition[] = [
  { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
  { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
  { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
];

/**
 * The toolbar bell: the unread count, and the inbox as a non-modal panel under it (full screen on a phone). It starts the inbox on
 * sign-in and stops it on sign-out.
 */
@Component({
  selector: 'juice-notification-bell',
  standalone: true,
  imports: [CdkConnectedOverlay, CdkOverlayOrigin, JuiceCount, JuiceIcon, JuiceIconButton, TranslatePipe, InboxPanelComponent],
  providers: NOTIFICATIONS_ICON_PROVIDERS,
  template: `
    <button juiceIconButton type="button" class="juice-bell" cdkOverlayOrigin #origin="cdkOverlayOrigin" #trigger
      data-testid="notification-bell"
      [attr.aria-label]="label('Notifications' | translate, 'unread' | translate)"
      [attr.title]="label('Notifications' | translate, 'unread' | translate)"
      [attr.aria-haspopup]="responsive.mobile() ? 'dialog' : 'true'"
      [attr.aria-expanded]="open() ? 'true' : 'false'"
      [attr.aria-controls]="open() ? panelId : null"
      (click)="toggle()">
      <juice-icon [name]="inbox.unread() ? 'notifications_active' : 'notifications'" [size]="20" />
      <juice-count class="juice-count--corner" [value]="inbox.unread()" />
    </button>
    <ng-template cdkConnectedOverlay [cdkConnectedOverlayOrigin]="origin" [cdkConnectedOverlayOpen]="form() === 'panel'"
      [cdkConnectedOverlayPositions]="positions" [cdkConnectedOverlayViewportMargin]="8" cdkConnectedOverlayPanelClass="juice-inbox-popover"
      [cdkConnectedOverlayUsePopover]="'inline'"
      (overlayOutsideClick)="onOutside($event)" (overlayKeydown)="onKeydown($event)" (detach)="onDetach()">
      <div class="juice-inbox-popover__surface" [id]="panelId" #surface>
        <juice-inbox-panel [followLinks]="followLinks()" />
      </div>
    </ng-template>
    <ng-template #fullscreen>
      <div class="juice-inbox-fullscreen" [id]="panelId">
        <juice-inbox-panel [followLinks]="followLinks()" closable (closed)="close()" />
      </div>
    </ng-template>
  `,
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

  readonly followLinks = input(true);

  protected readonly form = signal<'panel' | 'dialog' | null>(null);
  protected readonly open = computed(() => this.form() !== null);
  private readonly translate = inject(TranslateService);
  protected readonly panelId = `juice-inbox-${nextPanel++}`;
  protected readonly positions = POSITIONS;
  // read: else the reference is the JuiceIconButton component.
  private readonly trigger = viewChild.required('trigger', { read: ElementRef<HTMLButtonElement> });
  private readonly surface = viewChild<ElementRef<HTMLElement>>('surface');
  private readonly fullscreen = viewChild.required<TemplateRef<unknown>>('fullscreen');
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
    // Crossing the phone breakpoint while open: close the form that no longer fits (never a panel and a dialog at once).
    effect(() => {
      const mobile = this.responsive.mobile();
      untracked(() => {
        const form = this.form();
        if (form && (form === 'dialog') !== mobile) this.close();
      });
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
    if (this.responsive.mobile()) {
      this.form.set('dialog');
      const ref = this.dialog.open(this.fullscreen(), { size: 'lg', mobile: 'fullscreen', ariaLabel: this.translate.instant('Notifications'), restoreFocus: true });
      this.dialogRef = ref;
      ref.closed.subscribe(() => {
        if (this.dialogRef === ref) this.dialogRef = null;
        if (this.form() === 'dialog') this.form.set(null);
      });
      return;
    }
    this.form.set('panel');
    afterNextRender({ write: () => this.surface()?.nativeElement.querySelector<HTMLElement>('section')?.focus() }, { injector: this.injector });
  }

  close(returnFocus = true): void {
    const form = this.form();
    if (!form) return;
    this.form.set(null);
    if (form === 'dialog') {
      // restoreFocus returns the focus to the bell.
      const ref = this.dialogRef;
      this.dialogRef = null;
      ref?.close();
      return;
    }
    // Before the panel detaches, so the focus never falls to the page.
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  protected onDetach(): void {
    if (this.form() === 'panel') this.form.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  }

  protected onOutside(event: MouseEvent): void {
    // The bell itself toggles.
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
