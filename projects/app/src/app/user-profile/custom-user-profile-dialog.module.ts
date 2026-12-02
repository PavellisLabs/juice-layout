import { NgModule } from '@angular/core';
import { DialogModule } from '@angular/cdk/dialog';
import { ProfileDialogService } from '@juice-js/layout';
import { CustomUserProfileDialogService } from './user-profile-dialog.service';

@NgModule({
  imports: [DialogModule],
  providers: [
    {
      provide: ProfileDialogService,
      useClass: CustomUserProfileDialogService
    }
  ]
})
export class CustomUserProfileDialogModule {
}
