import { Component, ChangeDetectionStrategy, ChangeDetectorRef, DestroyRef, forwardRef, inject } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { MenuItem, MenuService, TenantService } from '@juice-js/core';
import { LayoutService } from '../../layout.service';
import { TooltipPosition } from '../tooltip/tooltip.directive';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { MenuActiveLink, MenuEntry, mostSpecificLink, pathOf } from '../menu-match';
import { PageSwitcherService } from '../../services/page-switcher.service';
import { MenuBadgeService } from '../../services/menu-badge.service';

@Component({
    selector: 'juice-nav-menu',
    templateUrl: './nav-menu.component.html',
    styleUrls: ['./nav-menu.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false,
    // Its groups read the entry on display from it as soon as a navigation ends, before their activeLink input catches up.
    providers: [{ provide: MenuActiveLink, useExisting: forwardRef(() => NavMenuComponent) }]
})
export class NavMenuComponent implements MenuActiveLink {
  isExpanded = false;
  isMobile = false;
  items: MenuItem[] = [];
  /** The items the side menu shows: all but those marked `inMenu: false` (the page switcher still offers them). */
  menuItems: MenuItem[] = [];
  TooltipPosition: typeof TooltipPosition = TooltipPosition;

  settingUrl: string|null|undefined;
  /** The counts on the entries ({@link MenuBadgeService}). */
  protected readonly badges = inject(MenuBadgeService);

  constructor(private service: MenuService, 
    public layout: LayoutService, private tenantService: TenantService,
    private route: ActivatedRoute,
    private breakpointObserver: BreakpointObserver,
    private cdr: ChangeDetectorRef,
    private switcher: PageSwitcherService) {
    
    if(route.snapshot.data['settingUrl']){
      this.settingUrl = route.snapshot.data['settingUrl'];
    }else{
      this.settingUrl = layout.settingUrl();
    }
    // Async callbacks don't trigger change detection in zoneless apps (the Angular 22 default), so mark explicitly.
    tenantService.getTenantIdentifier().then(tenant => {
      this.settingUrl = this.settingUrl?.injectTenant(tenant);
      this.cdr.markForCheck();
    });

    breakpointObserver.observe([
      Breakpoints.HandsetLandscape,
      Breakpoints.HandsetPortrait
    ]).subscribe(result => {
      this.isMobile = result.matches;
      this.isExpanded = result.matches ? true : this.layout.isMenuOpen();
      this.cdr.markForCheck();
    });
    this.service.getMenu().subscribe(items => {
      console.debug('Menu items', JSON.parse(JSON.stringify(items)));
      this.items = items;
      // A group shows while it has pages to show; one whose pages are all kept out shows as its own page, if it has one.
      this.groups = new Set(items.filter(i => i.menuChildren().length > 0));
      this.menuItems = items.filter(i => i.inMenu !== false && (this.groups.has(i) || i.hasOwnPage()));
      // The switcher offers the same items: one load, renewed whenever the shell (and this menu) is built again.
      this.switcher.setItems(items);
      this.refreshActive();
      this.cdr.markForCheck();
    });
    const navigations = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.refreshActive();
      this.cdr.markForCheck();
    });
    inject(DestroyRef).onDestroy(() => navigations.unsubscribe());
  }

  /** The items that show as a group: they have pages the side menu shows. */
  groups = new Set<MenuItem>();

  private readonly router = inject(Router);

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

  toggle() {
    this.layout.toggleMenu();
    this.isExpanded = this.layout.isMenuOpen();
  }

  mouseEnter() {
    if(!this.isMobile){
      this.isExpanded = true;
    }
  }
  mouseLeave() {
    if(!this.isMobile){
      this.isExpanded = this.layout.isMenuOpen();
    }
  }

}
