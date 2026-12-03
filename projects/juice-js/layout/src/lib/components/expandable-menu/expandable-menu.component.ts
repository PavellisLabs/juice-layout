import { JuiceRailTip } from '../rail-tip/rail-tip.directive';
import {
  Component, Input, ChangeDetectionStrategy, ChangeDetectorRef, DestroyRef, ViewEncapsulation, computed, inject, output, signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MenuItem } from '@juice-js/core';
import { IsActiveMatchOptions, NavigationEnd, Router, RouterLink } from '@angular/router';
import { JuiceIcon } from '@juice-js/icons';
import { filter } from 'rxjs/operators';
import { TooltipPosition } from '../tooltip/tooltip.directive';
import { MenuBadgeService } from '../../services/menu-badge.service';
import { MenuBadgeComponent } from '../menu-badge/menu-badge.component';
import { NAV_STYLES } from '../nav-styles';

import { ExactMatch as Exact, MenuActiveLink, SectionMatch as Section, isRoot, linkMatch, pathOf } from '../menu-match';

let nextId = 0;

/**
 * A menu item with children: a header that opens and closes them. The group opens itself whenever a navigation lands
 * on one of its pages (also one kept out of the menu, `inMenu: false`), even if it was closed by hand. A header with a
 * page of its own links to that page (and opens the group), with a separate button to open and close it; one without
 * (`routerLink: ''`) is that button.
 */
@Component({
    selector: 'juice-expandable-menu',
    templateUrl: './expandable-menu.component.html',
    styles: NAV_STYLES,
    encapsulation: ViewEncapsulation.None,
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [RouterLink, NgTemplateOutlet, JuiceIcon, MenuBadgeComponent, JuiceRailTip],
    host: { 'class': 'juice-nav-group', '[class.menu-expanded]': 'isExpanded', '[class.juice-nav--expanded]': 'isExpanded',
      '[class.juice-nav-group--open]': 'expanded()' }
})
export class ExpandableMenuComponent {
  private readonly router = inject(Router);
  /** The side menu it is in, which knows the entry on display as soon as a navigation ends. */
  private readonly menu = inject(MenuActiveLink, { optional: true });
  private readonly cdr = inject(ChangeDetectorRef);
  private _item: MenuItem = {} as MenuItem;
  protected readonly badges = inject(MenuBadgeService);
  private readonly itemId = signal('');
  private readonly childIds = signal<readonly string[]>([]);
  private readonly _expanded = signal(false);
  /** Whether the group's pages show (opened or closed by hand, or by a navigation). */
  readonly expanded = this._expanded.asReadonly();
  /** The group was opened (by hand or by a navigation). */
  readonly opened = output<void>();
  /** The id of the list of its pages (the header's `aria-controls`). */
  readonly listId = `juice-nav-group-${++nextId}`;
  /** The header's own count, shown while the group is open. */
  protected readonly ownBadge = computed(() => this.badges.get(this.itemId()));
  /** While the group is closed: its own count and its pages' together. */
  protected readonly closedBadge = this.badges.total(computed(() => [this.itemId(), ...this.childIds()]));

  /** Whether labels show (the menu is unfolded). */
  @Input()
  isExpanded = false;

  /**
   * The path of the entry on display across the whole menu (the most specific one, see `mostSpecificLink`), given by
   * the menu. Left out (undefined), the group goes by its own pages alone.
   */
  @Input()
  set activeLink(value: string | null | undefined) {
    const before = this._activeLink;
    this._activeLink = value;
    this.update();
    // Outside a side menu (no MenuActiveLink), the group opens when the mark arrives on it; in one, the navigation does it.
    if (!this.menu && value !== before && this.open) this.setExpanded(true);
  }
  get activeLink(): string | null | undefined { return this._activeLink; }
  private _activeLink?: string | null;

  /** The entry on display: the menu's, current as soon as a navigation ends; else the input's. */
  private get current(): string | null | undefined {
    return this.menu ? this.menu.activeLink : this._activeLink;
  }

  @Input()
  set item(value: MenuItem) {
    this._item = value;
    this.children = value?.menuChildren?.() ?? [];
    this.itemId.set(value?.id ?? '');
    this.childIds.set(this.children.map(c => c.id));
    this.update();
  }
  get item(): MenuItem { return this._item; }

  TooltipPosition: typeof TooltipPosition = TooltipPosition;
  /** The children the side menu shows. */
  children: MenuItem[] = [];
  /** Whether a page of the group (its own, or any child's, or one under them) is on display. */
  open = false;
  /** Whether to highlight the header: it has a page of its own and that page is on display. */
  headerActive = false;
  /** The header's own page, or null: a header without one (or linking to a child's page) only opens and closes. */
  headerLink: string | null = null;

  constructor() {
    let path = this.path();
    const navigations = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => {
      this.update();
      // Arriving on one of its pages opens the group, also after it was closed by hand on an earlier one; staying on
      // the same page (a filter writing the query string) leaves it as the user left it.
      const now = this.path();
      if (this.open && now !== path) this.setExpanded(true);
      path = now;
      this.cdr.markForCheck();
    });
    inject(DestroyRef).onDestroy(() => navigations.unsubscribe());
  }

  /** Opens or closes the group's pages. */
  setExpanded(value: boolean): void {
    if (this._expanded() === value) return;
    this._expanded.set(value);
    if (value) this.opened.emit();
    this.cdr.markForCheck();
  }

  toggle(): void {
    this.setExpanded(!this._expanded());
  }

  private update() {
    const item = this._item;
    const all = item?.children ?? [];
    const links = all.map(c => c.routerLink).filter(l => !!l);
    this.headerLink = item?.hasOwnPage?.() ? item.routerLink : null;
    // Given the menu's entry on display, the header is marked as the menu's other entries are (also on the pages under it,
    // and by its activePaths); alone, on its own page only.
    this.headerActive = this.current !== undefined ? this.isMenuActive(this.headerLink) : this.isActive(this.headerLink, Exact);
    // The header's own page opens the group with the pages under it, unless it is the home page or the tenant's root.
    const headerSection = !!this.headerLink && !isRoot(item.rawRouterLink);
    const open = this.headerActive || (headerSection && this.isActive(this.headerLink, Section))
      || all.some(c => this.isActive(c.routerLink, this.matching(c.routerLink, links)))
      || all.some(c => this.isMenuActive(c.routerLink));   // by the menu's mark: also by activePaths, also a page kept out of the menu
    // The group follows a change of `open` (as a bound [expanded] did in 2.x); in between, the user's hand wins.
    if (open !== this.open) {
      this.open = open;
      this.setExpanded(open);
    }
  }

  /** The URL's path, without query string or fragment. */
  private path(): string {
    return this.router.url.replace(/[?#].*$/, '');
  }

  /** Whether a page of the group is the page on display. */
  protected isChildActive(child: MenuItem): boolean {
    if (this.current === undefined) return this.isActive(child.routerLink, this.matching(child.routerLink));
    return this.isMenuActive(child.routerLink);
  }

  /** Whether the menu's entry on display (activeLink) is this link. */
  private isMenuActive(link: string | null | undefined): boolean {
    const current = this.current;
    return current != null && !!link && pathOf(this.router.parseUrl(link)) === current;
  }

  /**
   * How a child's link matches: with the pages under it, unless other pages of the group sit under it too (a link to
   * `/` or to the tenant's root), which would make it match every page.
   */
  protected matching(link: string, links: readonly string[] = this.childLinks): IsActiveMatchOptions {
    return linkMatch(link, links);
  }

  private get childLinks(): string[] {
    return (this._item?.children ?? []).map(c => c.routerLink).filter(l => !!l);
  }

  private isActive(link: string | null | undefined, options: IsActiveMatchOptions): boolean {
    return !!link && this.router.isActive(this.router.parseUrl(link), options);
  }
}
