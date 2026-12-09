import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { AuthConfig, MemoryStorage, OAuthService, OAuthStorage, provideOAuthClient } from 'angular-oauth2-oidc';
import { TenantService } from '@juice-js/core';

import { AuthModule } from './auth.module';

describe('AuthModule.forRoot clock skew (#103)', () => {
  function oauthWith(options: object): OAuthService {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideOAuthClient(),
        { provide: OAuthStorage, useClass: MemoryStorage },
        { provide: TenantService, useValue: null },
        ...AuthModule.forRoot({ basePath: 'https://app.test/auth', issuer: 'https://id.test', ...options }).providers!,
      ],
    });
    const oauth = TestBed.inject(OAuthService);
    oauth.configure(TestBed.inject(AuthConfig));
    return oauth;
  }

  /** A token that expired `ago` seconds before now. */
  function expired(oauth: OAuthService, ago: number): void {
    const storage = TestBed.inject(OAuthStorage);
    storage.setItem('access_token', 'a.b.c');
    storage.setItem('expires_at', String(Date.now() - ago * 1000));
  }

  it('defaults to 60 s, so a token the API already refuses (past its 5 min skew) is no longer valid here', () => {
    const oauth = oauthWith({});
    expect(TestBed.inject(AuthConfig).clockSkewInSec).toBe(60);
    // Inside (60 s client skew, 300 s server skew]: the library's own default (600 s) would still call it valid.
    expired(oauth, 120);
    expect(oauth.hasValidAccessToken()).toBeFalse();
  });

  it('still allows a token within the 60 s skew', () => {
    const oauth = oauthWith({});
    expired(oauth, 30);
    expect(oauth.hasValidAccessToken()).toBeTrue();
  });

  it('keeps a skew the app configures', () => {
    const oauth = oauthWith({ clockSkewInSec: 600 });
    expired(oauth, 120);
    expect(oauth.hasValidAccessToken()).toBeTrue();
  });
});
