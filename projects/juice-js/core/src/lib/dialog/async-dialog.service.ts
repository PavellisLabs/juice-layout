// Type-only: core's bundle must not import @angular/material at runtime (Material-free packages import core). The defaults keep
// 2.x subclasses typed as before; a Material-free one names its own dialog service and ref (CDK `Dialog` and `DialogRef`).
import type { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { Directive } from '@angular/core';

/**
 * A dialog opened from a service: `open(data)` resolves to the dialog's ref. Subclasses inject the dialog service they use and
 * pass it to `super()`; it is `this.matDialog` whichever service it is (the name is kept for 2.x subclasses).
 */
@Directive()
export abstract class AsyncDialog<ComponentType, DataType, ReturnType = unknown,
    DialogService = MatDialog, DialogRefType = MatDialogRef<ComponentType, ReturnType>> {
  constructor(protected matDialog: DialogService) {
  }

  abstract open(data: DataType): Promise<DialogRefType>;
}
