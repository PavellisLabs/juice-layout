import { Component, OnInit, ChangeDetectionStrategy, ChangeDetectorRef, inject } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { OAuthService } from 'angular-oauth2-oidc';
import { TranslatePipe } from '@ngx-translate/core';
import { JuiceButton } from '@juice-js/ui';
import { UserProfile } from '../user-profile/user-profile.model';

/** The built-in profile dialog's content: who is signed in, and Logout. */
@Component({
    selector: 'juice-user-profile-dialog',
    templateUrl: './user-profile-dialog.component.html',
    styleUrls: ['./user-profile-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [TranslatePipe, JuiceButton],
})
export class UserProfileDialogComponent implements OnInit{
  username = '';
  name = '';
  email = '';
  loggedin = false;
  private readonly ref = inject(DialogRef, { optional: true });

  constructor(private auth: OAuthService, private cdr: ChangeDetectorRef) {
  }

  ngOnInit(): void {
    if(this.auth.hasValidIdToken()){
      const claims = this.auth.getIdentityClaims();
      if(claims['preferred_username']){
        this.setValues(claims);
      }else{
        this.auth.loadUserProfile().then(info => {
          const userProfile = info as UserProfile;
          if(userProfile){
            this.setValues(userProfile.info);
            // Resolved outside an event: mark explicitly for zoneless apps.
            this.cdr.markForCheck();
          }
        });
      }
    }
  }

  setValues(claims: Record<string, unknown> | { preferred_username: string }){
    const c = claims as Record<string, unknown>;
    this.username = String(c['preferred_username'] ?? '');
    this.name = String(c['name'] ?? '');
    this.email = String(c['email'] ?? '');
    this.loggedin = true;
  }

  close(){
    this.ref?.close();
  }

  logout(){
    this.auth.loadDiscoveryDocument().then(() => {
      this.auth.logOut();
    });
  }
}
