import { IsActiveMatchOptions } from '@angular/router';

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
