import { Injectable, inject } from '@angular/core';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Overlay } from '@angular/cdk/overlay';
import { ProfileDialogService } from '../user-profile/profile-dialog.service';
import { UserProfileDialogComponent } from './user-profile-dialog.component';

/** The built-in profile dialog: name, email and Logout, under the avatar (CDK Dialog: focus trap, Escape, focus given back). */
@Injectable()
export class UserProfileDialogService extends ProfileDialogService {
    private readonly overlay = inject(Overlay);

    constructor(dialog: Dialog) {
        super(dialog);
    }

    async open(_data: string): Promise<DialogRef<unknown, unknown>> {
        return this.matDialog.open(UserProfileDialogComponent, {
            panelClass: 'juice-dialog-panel',
            positionStrategy: this.overlay.position().global().top('56px').right('12px'),
            ariaLabelledBy: 'juice-profile-title',
            restoreFocus: true,
            ariaModal: true,
        }) as DialogRef<unknown, unknown>;
    }
}
