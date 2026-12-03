import { ChangeDetectionStrategy, Component, DestroyRef, ViewEncapsulation, computed, inject, isDevMode, output, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { MenuItem, MenuService } from '@juice-js/core';
import { JuiceIcon } from '@juice-js/icons';
import { filter } from 'rxjs/operators';
import { mostSpecificLink, pathOf } from '../menu-match';

/** The most top-level destinations a bottom bar shows; with more, the product keeps the drawer. */
export const BOTTOM_NAV_MAX = 5;

/** A top-level entry's link: its own page, else its first page. */
function linkOf(item: MenuItem): string | null {
  if (item.routerLink && (!item.children?.length || item.hasOwnPage?.())) return item.routerLink;
  return item.children?.find(c => c.inMenu !== false)?.routerLink ?? item.routerLink ?? null;
}

/**
 * The phone's bottom bar (LayoutConfig.mobileNav = 'bottom-bar'): the menu's top-level destinations, icon over label, the page on
 * display marked (`aria-current`, accent and weight, not colour alone). Only for menus of five or fewer top-level entries:
 * `usable` turns false above that and the shell keeps the drawer (a dev-mode warning says why). The drawer stays available from
 * the menu button for everything else.
 */
@Component({
  selector: 'juice-bottom-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [RouterLink, TranslatePipe, JuiceIcon],
  host: { class: 'juice-bottom-nav' },
  template: `
    @if (usable()) {
      <nav class="juice-bottom-nav__bar" [attr.aria-label]="'Main sections' | translate">
        <ul>
          @for (e of entries(); track e.item) {
            <li>
              <a class="juice-bottom-nav__item" [routerLink]="e.link" [class.active]="e.link === active()"
                [attr.aria-current]="e.link === active() ? 'page' : null" (click)="navigated.emit()">
                <juice-icon [name]="e.item.icon" [size]="20" />
                <span class="juice-bottom-nav__label">{{ e.item.label | translate }}</span>
              </a>
            </li>
          }
        </ul>
      </nav>
    }
  `,
  styles: `
    .juice-bottom-nav { display: block; flex: none; }
    .juice-bottom-nav__bar {
      border-top: 1px solid var(--juice-header-border);
      background: var(--juice-header-bg);
      padding: 0 env(safe-area-inset-right, 0px) env(safe-area-inset-bottom, 0px) env(safe-area-inset-left, 0px);
    }
    .juice-bottom-nav ul { display: flex; margin: 0; padding: 0; list-style: none; }
    .juice-bottom-nav li { flex: 1 1 0; min-width: 0; }
    .juice-bottom-nav__item {
      position: relative;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
      min-height: 3.5rem; padding: var(--juice-space-1) 2px;
      color: var(--juice-color-text-muted); text-decoration: none;
      font-family: var(--juice-font-sans); font-size: var(--juice-text-xs); line-height: 1.3;
    }
    .juice-bottom-nav__label { max-width: 100%; text-align: center; overflow-wrap: anywhere; }
    .juice-bottom-nav__item.active { color: var(--juice-color-accent-emphasis); font-weight: var(--juice-weight-semibold); }
    .juice-bottom-nav__item.active::before {
      content: ''; position: absolute; top: 0; left: 30%; right: 30%; height: 3px;
      border-radius: 0 0 3px 3px; background: var(--juice-color-accent);
    }
    .juice-bottom-nav__item:focus-visible { outline: 2px solid var(--juice-color-focus-ring); outline-offset: -2px; }
  `,
})
export class BottomNavComponent {
  /** The viewer went somewhere from the bar. */
  readonly navigated = output<void>();

  private readonly router = inject(Router);
  private readonly items = signal<MenuItem[]>([]);
  private readonly url = signal(this.router.url);

  protected readonly entries = computed(() =>
    this.items().filter(i => i.inMenu !== false).map(item => ({ item, link: linkOf(item) })).filter(e => !!e.link) as
      { item: MenuItem; link: string }[]);
  /** Whether the bar can show: one to five destinations. */
  readonly usable = computed(() => this.entries().length > 0 && this.entries().length <= BOTTOM_NAV_MAX);
  /** The link of the entry on display: the most specific match over every entry and the pages under it. */
  protected readonly active = computed(() => {
    this.url();
    const owner = new Map<string, string>();
    const candidates = this.entries().flatMap(e => [e.item, ...(e.item.children ?? [])].map(i => {
      if (i.routerLink) owner.set(pathOf(this.router.parseUrl(i.routerLink)), e.link);
      return { link: i.routerLink, activePaths: i.activePaths };
    }));
    const best = mostSpecificLink(this.router, candidates);
    return best === null ? null : owner.get(best) ?? null;
  });

  constructor() {
    const menu = inject(MenuService).getMenu().subscribe(items => {
      this.items.set(items);
      const n = items.filter(i => i.inMenu !== false).length;
      if (n > BOTTOM_NAV_MAX && isDevMode()) {
        console.warn(`juice-bottom-nav: ${n} top-level entries; a bottom bar holds ${BOTTOM_NAV_MAX}. Using the drawer instead.`);
      }
    });
    const nav = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.url.set(this.router.url));
    inject(DestroyRef).onDestroy(() => { menu.unsubscribe(); nav.unsubscribe(); });
  }
}
