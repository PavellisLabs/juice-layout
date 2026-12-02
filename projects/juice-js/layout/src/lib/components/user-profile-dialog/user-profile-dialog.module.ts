import { NgModule } from '@angular/core';
import { DialogModule } from '@angular/cdk/dialog';
import { ProfileDialogService } from '../user-profile/profile-dialog.service';
import { UserProfileDialogService } from './user-profile-dialog.service';

/** The built-in profile dialog behind the avatar. Standalone apps: `provideUserProfileDialog()`. */
@NgModule({
  imports: [DialogModule],
  providers: [
    {
      provide: ProfileDialogService,
      useClass: UserProfileDialogService
    }
  ]
})
export class UserProfileDialogModule {
}

/** The built-in profile dialog behind the avatar, for standalone apps. */
export function provideUserProfileDialog() {
  return [{ provide: ProfileDialogService, useClass: UserProfileDialogService }];
}
