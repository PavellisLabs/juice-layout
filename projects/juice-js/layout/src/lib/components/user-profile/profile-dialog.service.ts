import type { Dialog, DialogRef } from '@angular/cdk/dialog';
import { AsyncDialog } from '@juice-js/core';

/**
 * Opens the profile dialog when the viewer clicks their avatar. Provide your own subclass to show your own profile: inject the
 * CDK `Dialog` and pass it to `super()`; `open(imageUrl)` resolves to the `DialogRef`.
 */
export abstract class ProfileDialogService extends AsyncDialog<unknown, string, unknown, Dialog, DialogRef<unknown, unknown>> {

}
