import { inject, Injectable } from '@angular/core';

import { NgxMdDialogService } from '../components/mat-dialog/service/ngx-md-dialog.service';

@Injectable({ providedIn: 'root' })
export class ConfirmDeleteService {
  private readonly dialog = inject(NgxMdDialogService);

  public ask(kind: string, name: string, onConfirm: () => void): void {
    this.dialog.openMultiActionsDialog(
      {
        faIcon: ['fas', 'trash'],
        title: `Delete ${kind}?`,
        message: `${name} will be permanently deleted!`,
        action: [
          { label: 'Yes', color: '#d40000', handler: onConfirm },
          { label: 'Cancel', color: '#88a5db', handler: () => {} }
        ]
      },
      { width: '400px' }
    );
  }
}
