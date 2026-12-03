import { JuiceRailTip } from '../rail-tip/rail-tip.directive';
import {
  Component, ChangeDetectionStrategy, ChangeDetectorRef, DestroyRef, Input, ViewEncapsulation, forwardRef, inject,
} from '@angular/core';
import { MenuItem, MenuService, TenantService } from '@juice-js/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceIcon } from '@juice-js/icons';
import { filter } from 'rxjs/operators';
import { LayoutService } from '../../layout.service';
import { TooltipPosition } from '../tooltip/tooltip.directive';
import { MenuActiveLink, MenuEntry, mostSpecificLink, pathOf } from '../menu-match';
import { PageSwitcherService } from '../../services/page-switcher.service';
import { MenuBadgeService } from '../../services/menu-badge.service';
import { MenuBadgeComponent } from '../menu-badge/menu-badge.component';
import { ExpandableMenuComponent } from '../expandable-menu/expandable-menu.component';
import { NAV_STYLES } from '../nav-styles';

/**
 * The side menu: the app's menu items (MenuService), groups that open on their pages, counts (MenuBadgeService), and the
 * page on display marked. Unfolded it shows labels; folded, icons with the label as a tooltip and for screen readers.
 */
@Component({
    selector: 'juice-nav-menu',
    templateUrl: './nav-menu.component.html',
    styles: NAV_STYLES,
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, TranslatePipe, JuiceIcon, MenuBadgeComponent, ExpandableMenuComponent, JuiceRailTip],
    // Its groups read the entry on display from it as soon as a navigation ends, before their activeLink input catches up.
    providers: [{ provide: MenuActiveLink, useExisting: forwardRef(() => NavMenuComponent) }]
})
export class NavMenuComponent implements MenuActiveLink {
  items: MenuItem[] = [];
  /** The items the side menu shows: all but those marked `inMenu: false` (the page switcher still offers them). */
  menuItems: MenuItem[] = [];
  TooltipPosition: typeof TooltipPosition = TooltipPosition;
  /** On a phone the menu is a panel over the page, always with labels. */
  isMobile = false;

  /** The settings page (route data `settingUrl`, else LayoutConfig.settingUrl), with the tenant in it. */
  settingUrl: string|null|undefined;
  /** The counts on the entries ({@link MenuBadgeService}). */
  protected readonly badges = inject(MenuBadgeService);
  readonly layout = inject(LayoutService);

  /** Whether labels show: given by the shell, else on a phone or while the viewer keeps the menu open. */
  @Input()
  get isExpanded(): boolean {
    return this._expanded ?? (this.isMobile || this.layout.isMenuOpen());
  }
  set isExpanded(value: boolean | null | undefined) {
    this._expanded = value ?? null;
  }
  private _expanded: boolean | null = null;

  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  constructor() {
    const service = inject(MenuService);
    const tenantService = inject(TenantService);
    const route = inject(ActivatedRoute);
    const switcher = inject(PageSwitcherService);
    this.settingUrl = route.snapshot.data['settingUrl'] || this.layout.settingUrl();
    // Async callbacks don't trigger change detection in zoneless apps (the Angular 22 default), so mark explicitly.
    tenantService.getTenantIdentifier().then(tenant => {
      this.settingUrl = this.settingUrl?.injectTenant(tenant);
      this.cdr.markForCheck();
    });

    const menu = service.getMenu().subscribe(items => {
      this.items = items;
      // A group shows while it has pages to show; one whose pages are all kept out shows as its own page, if it has one.
      this.groups = new Set(items.filter(i => i.menuChildren().length > 0));
      this.menuItems = items.filter(i => i.inMenu !== false && (this.groups.has(i) || i.hasOwnPage()));
      // The switcher offers the same items: one load, renewed whenever the shell (and this menu) is built again.
      switcher.setItems(items);
      this.refreshActive();
      this.cdr.markForCheck();
    });
    const navigations = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.refreshActive();
      this.cdr.markForCheck();
    });
    inject(DestroyRef).onDestroy(() => { navigations.unsubscribe(); menu.unsubscribe(); });
  }

  /** The items that show as a group: they have pages the side menu shows. */
  groups = new Set<MenuItem>();

  /**
   * The path of the entry on display, across all the menu's entries (also the pages in groups): the most specific one,
   * so `/alerts/rules` is marked on `/alerts/rules` and `/alerts` is not.
   */
  activeLink: string | null = null;

  private refreshActive() {
    const entries: MenuEntry[] = [];
    for (const item of this.menuItems) {
      if (!this.groups.has(item)) entries.push({ link: item.routerLink, rawLink: item.rawRouterLink, activePaths: item.activePaths });
      else {
        if (item.hasOwnPage()) entries.push({ link: item.routerLink, rawLink: item.rawRouterLink, activePaths: item.activePaths });
        for (const child of item.children ?? []) {
          // A page kept out of the menu counts by its other paths only (its group opens on them); by its link, as before, it
          // leaves the mark to the entry it is under.
          const hidden = child.inMenu === false;
          if (hidden && !child.activePaths?.length) continue;
          entries.push({ link: child.routerLink, rawLink: child.rawRouterLink, activePaths: child.activePaths, pathsOnly: hidden });
        }
      }
    }
    this.activeLink = mostSpecificLink(this.router, entries);
  }

  /** Whether the entry is the page on display (or the page the one on display is under). */
  isCurrent(item: MenuItem): boolean {
    return this.activeLink !== null && !!item.routerLink && pathOf(this.router.parseUrl(item.routerLink)) === this.activeLink;
  }

  /** Flips the remembered open state (`IS_MENU_OPEN`). */
  toggle() {
    this.layout.toggleMenu();
    this._expanded = null;
  }
}
