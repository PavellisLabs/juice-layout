import { Component, ChangeDetectionStrategy, ChangeDetectorRef, DestroyRef, Type, effect, inject, untracked } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { JuiceIconButton } from '@juice-js/ui';
import { LAYOUT_TOOLBAR_ITEMS } from '../layout.config';
import { LayoutService } from '../layout.service';
import { SearchService } from '../services/search.service';
import { PageSwitcherService } from '../services/page-switcher.service';
import { PageSwitcherComponent } from '../components/page-switcher/page-switcher.component';
import { NavMenuComponent } from '../components/nav-menu/nav-menu.component';
import { SearchBarComponent } from '../components/search-bar/search-bar.component';
import { PaletteSwitchComponent } from '../components/palette-switch/palette-switch.component';
import { DarkModeComponent } from '../components/dark-mode/dark-mode.component';
import { UserProfileComponent } from '../components/user-profile/user-profile.component';
import { JuiceShell } from '../shell/shell';
import { JuiceHeader, JuiceSidebar } from '../shell/regions';
import { JuiceSidePanel } from '../shell/side-panel';

/**
 * The standard workspace: the route shell of a Juice app. The header (brand, search, page switcher, the app's toolbar items,
 * accent, theme, profile), the side menu (folded or not, remembered under `IS_MENU_OPEN`; a panel over the page on a phone) and the
 * routed page. Use it as a route's component: `{ path: '', component: PageComponent, children: [...] }`.
 */
@Component({
    selector: 'juice-standard-workspace, app-page',
    templateUrl: './page.component.html',
    styleUrls: ['./page.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterOutlet, RouterLink, NgComponentOutlet, TranslatePipe, JuiceIcon, JuiceIconButton, JuiceShell, JuiceHeader,
      JuiceSidebar, JuiceSidePanel, NavMenuComponent, SearchBarComponent, PaletteSwitchComponent, DarkModeComponent,
      UserProfileComponent],
})
export class PageComponent {
  /** The app's own toolbar items ({@link LAYOUT_TOOLBAR_ITEMS}). */
  readonly toolbarItems: Type<unknown>[] = inject(LAYOUT_TOOLBAR_ITEMS, { optional: true }) ?? [];
  readonly service = inject(LayoutService);
  /** The page switcher: its keys are live while the shell is, and the shell shows it (see the constructor). */
  readonly switcher = inject(PageSwitcherService);
  private readonly search = inject(SearchService);
  isMobile: boolean = false;
  /** On a phone: whether the menu panel is open. */
  isSnavOpenned: boolean = false;

  constructor() {
    const breakpointObserver = inject(BreakpointObserver);
    const cdr = inject(ChangeDetectorRef);
    const handset = [Breakpoints.HandsetLandscape, Breakpoints.HandsetPortrait];
    // The mode before the first render, from the media queries as they are now: drawn as desktop and then switched to a
    // phone's (the observer's answer arriving after first paint) shifted the whole page on a cold load at 390px.
    this.isMobile = breakpointObserver.isMatched(handset);
    const sub = breakpointObserver.observe(handset).subscribe(result => {
      if (result.matches !== this.isMobile) this.isSnavOpenned = false;
      this.isMobile = result.matches;
      cdr.markForCheck();
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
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
      const shown = {
        ref: dialog.open(PageSwitcherComponent, {
          panelClass: ['juice-dialog-panel', 'juice-page-switcher-panel'],
          width: '560px',
          maxWidth: 'calc(100vw - 32px)',
          positionStrategy: overlay.position().global().top('12vh').centerHorizontally(),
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

  public hideSidenavOnMobile(): void {
    if(this.isMobile){
      this.isSnavOpenned = false;
    }
  }

  public toggleSidenav(): void {
    this.isSnavOpenned = !this.isSnavOpenned;
  }

  /** The side menu's fold toggle: remembered under `IS_MENU_OPEN`. */
  public onCollapsedChange(collapsed: boolean): void {
    this.service.setMenuOpen(!collapsed);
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
