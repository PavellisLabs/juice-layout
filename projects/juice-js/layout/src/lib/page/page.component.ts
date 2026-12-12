import {
  Component, ChangeDetectionStrategy, DOCUMENT, DestroyRef, ElementRef, Injector, Signal, Type, afterNextRender, computed, effect, inject, signal, untracked,
  viewChild,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { JUICE_BREAKPOINTS, JuiceIconButton, JuiceResponsive } from '@juice-js/ui';
import { LAYOUT_TOOLBAR_ITEMS } from '../layout.config';
import { LayoutService } from '../layout.service';
import { SearchService } from '../services/search.service';
import { PageSwitcherService } from '../services/page-switcher.service';
import { PageSwitcherComponent } from '../components/page-switcher/page-switcher.component';
import { NavMenuComponent } from '../components/nav-menu/nav-menu.component';
import { SearchBarComponent } from '../components/search-bar/search-bar.component';
import { GoToComponent } from '../components/go-to/go-to.component';
import { PaletteSwitchComponent } from '../components/palette-switch/palette-switch.component';
import { DarkModeComponent } from '../components/dark-mode/dark-mode.component';
import { UserProfileComponent } from '../components/user-profile/user-profile.component';
import { JuiceShell } from '../shell/shell';
import { JuiceHeader, JuiceSidebar } from '../shell/regions';
import { JuiceSidePanel } from '../shell/side-panel';
import { HeaderMoreComponent } from '../components/header-more/header-more.component';
import { BottomNavComponent } from '../components/bottom-nav/bottom-nav.component';

/** The workspace the shell draws: full desktop, compact tablet (icon rail) or focused mobile (drawer). */
export type JuiceWorkspace = 'desktop' | 'tablet' | 'mobile';

/** The rail's width in px (--juice-sidebar-collapsed-width, 4rem). */
const RAIL_WIDTH = 64;

/**
 * The standard workspace: the route shell of a Juice app. The header (brand, search, the app's go-to lookup, page switcher, the app's toolbar items,
 * accent, theme, profile), the side menu (folded or not, remembered under `IS_MENU_OPEN`; a panel over the page on a phone) and the
 * routed page. Use it as a route's component: `{ path: '', component: PageComponent, children: [...] }`.
 */
@Component({
    selector: 'juice-standard-workspace, app-page',
    templateUrl: './page.component.html',
    styleUrls: ['./page.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterOutlet, RouterLink, NgComponentOutlet, TranslatePipe, JuiceIcon, JuiceIconButton, JuiceShell, JuiceHeader,
      JuiceSidebar, JuiceSidePanel, NavMenuComponent, SearchBarComponent, GoToComponent, PaletteSwitchComponent, DarkModeComponent,
      UserProfileComponent, HeaderMoreComponent, BottomNavComponent],
})
export class PageComponent {
  /** The app's own toolbar items ({@link LAYOUT_TOOLBAR_ITEMS}). */
  readonly toolbarItems: Type<unknown>[] = inject(LAYOUT_TOOLBAR_ITEMS, { optional: true }) ?? [];
  readonly service = inject(LayoutService);
  /** The page switcher: its keys are live while the shell is, and the shell shows it (see the constructor). */
  readonly switcher = inject(PageSwitcherService);
  private readonly search = inject(SearchService);
  private readonly responsive = inject(JuiceResponsive);
  /** The viewport's width in px, for the rail's room check. */
  private readonly width = signal(inject(DOCUMENT).defaultView?.innerWidth ?? JUICE_BREAKPOINTS.desktop);

  /**
   * Desktop from 1024px, tablet from 768px, mobile below (the design tokens' breakpoints, JuiceResponsive). A tablet whose content
   * would be narrower than LayoutConfig.railMinContent beside the rail uses the drawer instead. Right on the first render: the
   * media queries are read synchronously, so a phone never paints the desktop shell first.
   */
  readonly workspace: Signal<JuiceWorkspace> = computed(() => {
    const size = this.responsive.size();
    if (size !== 'tablet') return size;
    return this.width() - RAIL_WIDTH < this.service.railMinContent() ? 'mobile' : 'tablet';
  });
  /** Tablet: the rail unfolded over the content. Never remembered: the next visit starts folded. */
  readonly railOpen = signal(false);
  private readonly shell = viewChild(JuiceShell);
  private readonly menuButton = viewChild('menuButton', { read: ElementRef<HTMLButtonElement> });
  private readonly injector = inject(Injector);
  /** Whether the menu shows labels: the remembered choice on a desktop, the overlay on a tablet. */
  readonly navExpanded = computed(() => (this.workspace() === 'tablet' ? this.railOpen() : this.service.menuOpen()));

  /** The drawer workspace (a phone, or a tablet too narrow for the rail). */
  get isMobile(): boolean {
    return this.workspace() === 'mobile';
  }
  /** On a phone: whether the menu panel is open. */
  isSnavOpenned: boolean = false;

  constructor() {
    const win = inject(DOCUMENT).defaultView;
    const onResize = () => this.width.set(win!.innerWidth);
    win?.addEventListener('resize', onResize, { passive: true });
    inject(DestroyRef).onDestroy(() => win?.removeEventListener('resize', onResize));
    // Changing workspace closes whatever floated: the drawer and the unfolded rail.
    let last = untracked(this.workspace);
    effect(() => {
      const now = this.workspace();
      if (now === last) return;
      last = now;
      this.isSnavOpenned = false;
      this.railOpen.set(false);
    });
    this.hostPageSwitcher();
  }

  /**
   * Shows the page switcher in a CDK dialog while it is open (the dialog brings the focus trap, Escape, the backdrop and
   * gives focus back), and its keys while the shell is on screen.
   */
  private hostPageSwitcher(): void {
    const dialog = inject(Dialog);
    const overlay = inject(Overlay);
    /** The dialog on display; `closing` once the switcher closed it (not Escape or the backdrop). */
    let current: { ref: DialogRef<unknown, PageSwitcherComponent>, closing: boolean } | null = null;
    const show = () => {
      // On a phone the switcher takes the whole screen: the field pinned at the top, the results fill the rest.
      const phone = this.isMobile;
      const shown = {
        ref: dialog.open(PageSwitcherComponent, {
          panelClass: ['juice-dialog-panel', 'juice-page-switcher-panel', ...(phone ? ['juice-page-switcher-panel--fullscreen'] : [])],
          width: phone ? '100vw' : '560px',
          maxWidth: phone ? '100vw' : 'calc(100vw - 32px)',
          ...(phone ? { height: '100dvh' } : {}),
          positionStrategy: phone ? overlay.position().global().top('0').left('0') : overlay.position().global().top('12vh').centerHorizontally(),
          autoFocus: 'first-tabbable',
          restoreFocus: true,
          ariaModal: true,
          ariaLabel: 'Go to page',
        }),
        closing: false,
      };
      current = shown;
      shown.ref.closed.subscribe(() => {
        if (current !== shown) return;                     // a newer one is on display
        current = null;
        if (!shown.closing) this.switcher.close();         // Escape or the backdrop
      });
    };
    inject(DestroyRef).onDestroy(this.switcher.attach());
    inject(DestroyRef).onDestroy(() => current?.ref.close());
    effect(() => {
      const open = this.switcher.isOpen();
      if (open && (!current || current.closing)) {
        untracked(show);                                   // only isOpen drives this effect; also while the last one is closing
      } else if (!open && current && !current.closing) {
        current.closing = true;
        const closing = current.ref;
        untracked(() => closing.close());
      }
    });
  }

  /**
   * Phone: following a link in the drawer closes it and gives the focus to Menu. A group's toggle only expands the group: the
   * drawer stays open with the focus on it. Without an event (a host's own call) it closes, as before 3.2.2.
   */
  public hideSidenavOnMobile(event?: Event): void {
    if (!this.isMobile || (event && !(event.target as Element | null)?.closest?.('a[href]'))) return;
    this.isSnavOpenned = false;
    // The panel gives the focus back only to what had it, and a tap in WebKit opens it without focusing Menu.
    this.menuButton()?.nativeElement.focus();
  }

  public toggleSidenav(): void {
    this.isSnavOpenned = !this.isSnavOpenned;
  }

  /** The side menu's fold toggle: remembered under `IS_MENU_OPEN` on a desktop; on a tablet it only floats the rail open. */
  public onCollapsedChange(collapsed: boolean): void {
    if (this.workspace() === 'tablet') this.railOpen.set(!collapsed);
    else this.service.setMenuOpen(!collapsed);
  }

  /** Tablet: following a link in the unfolded rail folds it again and moves the focus to the page it opened. */
  public onRailNavigate(event: Event): void {
    if (this.workspace() !== 'tablet' || !this.railOpen() || !(event.target as Element | null)?.closest?.('a[href]')) return;
    this.railOpen.set(false);
    afterNextRender({ write: () => this.shell()?.skipToContent() }, { injector: this.injector });
  }

  /**
   * The routed page just became visible — offer search if it supports it.
   *
   * Driven by the outlet rather than by router events on purpose: the outlet does not
   * deactivate for a cancelled navigation or a param-only change that reuses the
   * component, so the box correctly survives both.
   */
  public onPageActivate(instance: unknown): void {
    this.search.bindPage(instance);
  }

  /** The routed page is going away — take the search box with it. */
  public onPageDeactivate(): void {
    this.search.unbindPage();
  }
}

/** The standard workspace preset (`<juice-standard-workspace>`): the same class as {@link PageComponent}. */
export const JuiceStandardWorkspace = PageComponent;
