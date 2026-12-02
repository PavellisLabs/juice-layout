import { IsActiveMatchOptions, Router, UrlTree } from '@angular/router';

/** A page and the pages under it (`/alerts` and `/alerts/42`), whatever the query string, fragment or matrix params. */
export const SectionMatch: IsActiveMatchOptions = { paths: 'subset', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };
/** Only the page itself, whatever the query string. */
export const ExactMatch: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', fragment: 'ignored', matrixParams: 'ignored' };

/** A link as written that names the home page or the tenant's root: `''`, `/`, `:tenant`. */
export function isRoot(rawLink: string | null | undefined): boolean {
  const path = (rawLink ?? '').replace(/[?#].*$/, '').replace(/^\/+|\/+$/g, '');
  return path === '' || path === ':tenant';
}

/**
 * How a menu link matches the URL on display: with the pages under it (`/alerts` is on display at `/alerts/42?x=1`),
 * unless the link is the home page or the tenant's root, or other links of the menu sit under it: those would make it
 * match every page.
 *
 * @param link the link, as the router gets it
 * @param others the links of the other entries beside it
 * @param rawLink the link as written (`:tenant` not yet replaced), when it is known
 */
export function linkMatch(link: string | null | undefined, others: readonly (string | null | undefined)[] = [],
    rawLink?: string | null): IsActiveMatchOptions {
  const path = (link ?? '').replace(/[?#].*$/, '').replace(/\/+$/, '');
  if (!path || (rawLink !== undefined && isRoot(rawLink))) return ExactMatch;
  return others.some(o => !!o && o !== link && o.replace(/[?#].*$/, '').startsWith(path + '/')) ? ExactMatch : SectionMatch;
}

/** The path of a URL, without query string, fragment or matrix params: `/tenants/x/alerts`. */
export function pathOf(url: UrlTree): string {
  const segments = url.root.children['primary']?.segments ?? [];
  return '/' + segments.map(s => s.path).join('/');
}

/**
 * The path of the entry on display: of all the entries (a page and the pages under it count), the one whose path is the
 * longest prefix of the URL. A page under another one (`/alerts/rules` beside `/alerts`) takes the mark from it; the
 * home page and the tenant's root only match themselves. Null when no entry matches.
 */
export function mostSpecificLink(router: Router, entries: readonly MenuEntry[]): string | null {
  const current = pathOf(router.parseUrl(router.url));
  let best: string | null = null;
  let bestScore = -1;
  for (const entry of entries) {
    if (!entry.link) continue;
    const path = pathOf(router.parseUrl(entry.link));
    const exactOnly = path === '/' || isRoot(entry.rawLink);
    const matches = !entry.pathsOnly && (current === path || (!exactOnly && current.startsWith(path + '/')));
    // An entry's other paths (MenuItem.activePaths) mark it as its own link does; the longest match wins either way, both
    // measured on the URL (a '*' counts as the segment it stands for).
    const score = Math.max(matches ? path.length : -1, ...(entry.activePaths ?? []).map(p => patternMatch(current, p)));
    if (score > bestScore) { best = path; bestScore = score; }
  }
  return best;
}

/** An entry of the menu, for {@link mostSpecificLink}. */
export interface MenuEntry {
  link: string | null | undefined;
  /** The link as written, when known (`:tenant` not yet replaced). */
  rawLink?: string | null;
  /** Its other paths (MenuItem.activePaths). */
  activePaths?: readonly string[];
  /** Only its other paths count, not its link: a page kept out of the menu, whose group opens on them. */
  pathsOnly?: boolean;
}

/**
 * How specific a match of `pattern` (an absolute path, `*` being any one segment) is on the path `current`: the length of the part of
 * `current` it matched (as a link's match is measured), when `current` is the pattern or a page under it; -1 otherwise. A pattern of no
 * segment (`/`, ``) matches nothing.
 */
export function patternMatch(current: string, pattern: string): number {
  const want = pattern.replace(/[?#].*$/, '').split('/').filter(s => !!s);
  if (want.length === 0) return -1;
  const have = current.split('/').filter(s => !!s);
  if (have.length < want.length) return -1;
  return want.every((s, i) => s === '*' || s === have[i]) ? have.slice(0, want.length).join('/').length + 1 : -1;
}

/**
 * The side menu's entry on display ({@link mostSpecificLink}), provided by the menu to its groups: up to date as soon as a navigation
 * ends, while their `activeLink` input waits for the next change detection.
 */
export abstract class MenuActiveLink {
  abstract readonly activeLink: string | null;
}
