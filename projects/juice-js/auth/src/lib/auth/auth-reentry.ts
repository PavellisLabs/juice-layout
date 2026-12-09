import { Injectable, Optional } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { OAuthService } from 'angular-oauth2-oidc';
import { TenantService } from '@juice-js/core';
import { AuthModuleConfig } from './auth-module.config';

/**
 * Sends the user to sign in again when the session can't be renewed (#103): the IdP ended it (sign-out elsewhere, an admin
 * logout, an idle timeout) and the refresh token is refused, so a page's calls would only keep failing with 401.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthReentry {
  /** The auth pages' path (`/auth`, or `/<tenant>/auth`): `login` and `unauthorized` live under it. */
  readonly path: string;
  private redirecting = false;

  constructor(private router: Router, private oauthService: OAuthService, options: AuthModuleConfig,
    @Optional() tenantService: TenantService) {
    this.path = new URL(options.basePath).pathname;
    if (tenantService) {
      const identifier = '/' + (tenantService.currentTenant?.identifier ?? '');
      this.path = this.path.replace('/:tenant', identifier);
    }
  }

  /** The sign-in page, coming back to `returnUrl` afterwards. */
  loginTree(returnUrl: string): UrlTree {
    return this.router.createUrlTree([`${this.path}/login`], { queryParams: { returnUrl } });
  }

  /**
   * Forgets the local tokens (no IdP round trip: the session there is already gone) and opens the sign-in page for the
   * current page. Once at a time, and never from the auth pages themselves, so a failing sign-in can't loop.
   */
  signInAgain(): void {
    const current = this.router.url;
    if (this.redirecting || current.split('?')[0].startsWith(`${this.path}/`)) {
      return;
    }
    this.redirecting = true;
    this.oauthService.logOut(true);
    void this.router.navigateByUrl(this.loginTree(current)).finally(() => (this.redirecting = false));
  }
}
