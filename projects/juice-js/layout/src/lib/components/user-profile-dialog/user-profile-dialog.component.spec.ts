import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Dialog } from '@angular/cdk/dialog';
import { OAuthModule } from 'angular-oauth2-oidc';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';

import { UserProfileDialogComponent } from './user-profile-dialog.component';
import { UserProfileDialogModule } from './user-profile-dialog.module';
import { ProfileDialogService } from '../user-profile/profile-dialog.service';

describe('UserProfileDialogComponent', () => {
  let component: UserProfileDialogComponent;
  let fixture: ComponentFixture<UserProfileDialogComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserProfileDialogComponent, UserProfileDialogModule, OAuthModule.forRoot()],
      providers: [provideHttpClient(withXhr(), withInterceptorsFromDi()), provideHttpClientTesting(), provideTranslateService()]
    });
    fixture = TestBed.createComponent(UserProfileDialogComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => TestBed.inject(Dialog).closeAll());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens in a CDK dialog, named by its title, and closes', async () => {
    const ref = await TestBed.inject(ProfileDialogService).open('');
    await fixture.whenStable();
    const container = document.querySelector('.cdk-dialog-container')!;
    expect(container).toBeTruthy();
    expect(container.getAttribute('aria-labelledby')).toBe('juice-profile-title');
    expect(document.getElementById('juice-profile-title')).toBeTruthy();
    ref.close();
    await fixture.whenStable();
    expect(document.querySelector('.cdk-dialog-container')).toBeNull();
  });
});
