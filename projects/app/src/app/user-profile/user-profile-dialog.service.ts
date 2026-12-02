import { Injectable } from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ProfileDialogService } from '@juice-js/layout';
import { UserProfileComponent } from './user-profile.component';

/** The playground's own profile dialog, in place of the layout's: layout 3 opens it with the CDK Dialog. */
@Injectable()
export class CustomUserProfileDialogService extends ProfileDialogService {
    constructor(dialog: Dialog) {
        super(dialog);
    }
    async open(_data: string): Promise<DialogRef<unknown, unknown>> {
        return this.matDialog.open(UserProfileComponent, { ariaLabelledBy: 'app-profile-title', ariaModal: true }) as DialogRef<unknown, unknown>;
    }
}
