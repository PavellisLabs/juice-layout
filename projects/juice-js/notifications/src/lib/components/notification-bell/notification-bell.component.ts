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
 * once the person is signed in (and again after a new sign-in), and stops it on sign-out. Crossing the phone breakpoint while the inbox is
 * open closes it, back to the bell (one form at a time); so does a navigation.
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
      <!-- The panel's own section is the one named region (its title); this is only the surface. -->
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

  /** The inbox's form while it is open: a panel under the bell, or full screen on a phone. */
  protected readonly form = signal<'panel' | 'dialog' | null>(null);
  protected readonly open = computed(() => this.form() !== null);
  private readonly translate = inject(TranslateService);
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

  constructor() {
    // The breakpoint moved past the phone while the inbox was open: close the form that no longer fits, back to the bell, so there is
    // never a panel and a dialog at once (nor a panel detached under the person's focus).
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
      // Its name is the inbox's, not a snapshot of the bell's (with a count that would go stale).
      const ref = this.dialog.open(this.fullscreen(), { size: 'lg', mobile: 'fullscreen', ariaLabel: this.translate.instant('Notifications'), restoreFocus: true });
      this.dialogRef = ref;
      ref.closed.subscribe(() => {
        if (this.dialogRef === ref) this.dialogRef = null;
        if (this.form() === 'dialog') this.form.set(null);
      });
      return;
    }
    this.form.set('panel');
    // Non-modal: move the focus to the panel's region so the keyboard continues there; Tab leaves it as from any region.
    afterNextRender({ write: () => this.surface()?.nativeElement.querySelector<HTMLElement>('section')?.focus() }, { injector: this.injector });
  }

  close(returnFocus = true): void {
    const form = this.form();
    if (!form) return;
    this.form.set(null);
    if (form === 'dialog') {
      // The dialog gives the focus back to the bell itself (restoreFocus).
      const ref = this.dialogRef;
      this.dialogRef = null;
      ref?.close();
      return;
    }
    // Before the panel detaches, so the focus never falls to the page.
    if (returnFocus) this.trigger().nativeElement.focus();
  }

  /** The overlay detached on its own (its origin left the page, say): the inbox is closed. */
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
