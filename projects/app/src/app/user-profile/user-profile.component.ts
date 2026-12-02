import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { DialogRef } from '@angular/cdk/dialog';
import { JuiceButton } from '@juice-js/ui';

@Component({
    selector: 'app-user-profile',
    templateUrl: './user-profile.component.html',
    styleUrls: ['./user-profile.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [JuiceButton],
})
export class UserProfileComponent {
  private readonly ref = inject(DialogRef, { optional: true });

  close(): void {
    this.ref?.close();
  }
}
