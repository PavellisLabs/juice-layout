import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { OAuthService } from 'angular-oauth2-oidc';
import { TenantService } from '@juice-js/core';

import { AuthReentry } from './auth-reentry';
import { AuthModuleConfig } from './auth-module.config';

describe('AuthReentry (#103)', () => {
  let reentry: AuthReentry;
  let oauth: { logOut: jasmine.Spy };
  let router: { url: string; createUrlTree: jasmine.Spy; navigateByUrl: jasmine.Spy };
  let navigated: (ok: boolean) => void;

  beforeEach(() => {
    oauth = { logOut: jasmine.createSpy('logOut') };
    router = {
      url: '/alerts?state=firing',
      createUrlTree: jasmine.createSpy('createUrlTree').and.callFake((commands: unknown[], extras?: unknown) => ({ commands, extras } as unknown as UrlTree)),
      navigateByUrl: jasmine.createSpy('navigateByUrl').and.callFake(() => new Promise<boolean>((done) => (navigated = done))),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: OAuthService, useValue: oauth },
        { provide: Router, useValue: router },
        { provide: AuthModuleConfig, useValue: { basePath: 'https://app.test/auth' } },
        { provide: TenantService, useValue: null },
      ],
    });
    reentry = TestBed.inject(AuthReentry);
  });

  it('forgets the local tokens without an IdP round trip and opens sign-in for the current page', () => {
    reentry.signInAgain();

    expect(oauth.logOut).toHaveBeenCalledOnceWith(true);
    expect(router.navigateByUrl).toHaveBeenCalledTimes(1);
    expect(router.navigateByUrl.calls.mostRecent().args[0]).toEqual(
      { commands: ['/auth/login'], extras: { queryParams: { returnUrl: '/alerts?state=firing' } } });
  });

  it('starts one redirect at a time, and another once that one has finished', async () => {
    reentry.signInAgain();
    reentry.signInAgain();
    expect(router.navigateByUrl).toHaveBeenCalledTimes(1);

    navigated(true);
    await Promise.resolve();
    await Promise.resolve();
    reentry.signInAgain();
    expect(router.navigateByUrl).toHaveBeenCalledTimes(2);
  });

  it('never redirects from the auth pages themselves, so a failing sign-in cannot loop', () => {
    for (const url of ['/auth/login?returnUrl=%2Falerts', '/auth/login-completed', '/auth/unauthorized?reason=role-mismatch']) {
      router.url = url;
      reentry.signInAgain();
    }
    expect(oauth.logOut).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });
});
