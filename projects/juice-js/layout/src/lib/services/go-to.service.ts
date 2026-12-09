import { Injectable, InjectionToken, inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';

/**
 * An app's "go to" lookup: type an ID or a name, press Enter, and the hit opens. The shell offers it on every page, in the top bar and in
 * the page switcher (Ctrl+K). `{ provide: JUICE_GO_TO, useValue: { placeholder: 'Go to ID…', resolve: q => … } }`; `useFactory` may `inject`.
 */
export interface JuiceGoTo {
  /** The top bar field's placeholder and accessible name, such as "Go to ID…". */
  placeholder: string;
  /** Where the query leads, or null when nothing matches. A rejection reads as a failed lookup. */
  resolve(query: string): Promise<UrlTree | string | null>;
}

export const JUICE_GO_TO = new InjectionToken<JuiceGoTo>('JUICE_GO_TO');

/** What a lookup came to: it opened the hit, found nothing, or failed. */
export type JuiceGoToOutcome = 'opened' | 'none' | 'failed';

/** Runs the app's {@link JUICE_GO_TO} lookup and opens the hit. */
@Injectable({ providedIn: 'root' })
export class GoToService {
  private readonly router = inject(Router);
  /** The app's lookup, if it has one. */
  readonly provider = inject(JUICE_GO_TO, { optional: true });

  async go(query: string): Promise<JuiceGoToOutcome> {
    const q = query.trim();
    if (!q || !this.provider) return 'none';
    let target: UrlTree | string | null;
    try {
      target = await this.provider.resolve(q);
    } catch {
      return 'failed';
    }
    if (target == null) return 'none';
    await this.router.navigateByUrl(target);
    return 'opened';
  }
}
