import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { LetDirective } from '@ngrx/component';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { PopoverBoxService } from '../components/mat-pop-over-box/src';
import { MaterialActions } from '../material/+state/material.action';
import { MaterialStatusEnum } from '../material/+state/enums/material-status.enum';
import { selectAllApprovedMaterials, selectMaterialDetails } from '../material/+state/material.selector';
import { MaterialItemBo } from '../material/bo/material-item.bo';
import { ConfirmDeleteService } from '../shared/confirm-delete.service';
import { CoursePortal } from './course-portal';
import { getFileType, isViewable, MaterialFiles, searchMaterials } from './material-files';

@Component({
  imports: [CommonModule, FaIconComponent, LetDirective],
  providers: [CoursePortal],
  templateUrl: './approved-materials.page.html',
  styleUrl: './approved-materials.page.scss'
})
export class ApprovedMaterialsPage implements OnInit {
  private readonly store = inject(Store);
  private readonly toastr = inject(ToastrService);
  private readonly popoverBoxService = inject(PopoverBoxService);
  private readonly confirmDelete = inject(ConfirmDeleteService);
  protected readonly portal = inject(CoursePortal);
  protected readonly files = inject(MaterialFiles);

  protected readonly getFileType = getFileType;
  protected readonly isViewable = isViewable;

  public readonly search$ = new BehaviorSubject('');
  public readonly filteredMaterials$ = combineLatest([
    this.store.select(selectAllApprovedMaterials),
    this.search$
  ]).pipe(map(([materials, search]) => searchMaterials(materials, search)));

  constructor() {
    this.store.select(selectMaterialDetails).pipe(takeUntilDestroyed()).subscribe(state => {
      if (state?.status === MaterialStatusEnum.deleteSuccess) {
        this.toastr.clear();
        this.toastr.success('Material deleted successfully', 'Success');
      }

      if (state?.status === MaterialStatusEnum.deleteFailure) {
        this.toastr.clear();
        this.toastr.error(state.error?.message || 'Something went wrong', 'Error', { timeOut: 4000 });
        this.store.dispatch(MaterialActions.resetMaterialState());
      }
    });
  }

  ngOnInit(): void {
    this.store.dispatch(MaterialActions.loadApprovedMaterialsByCourse({ courseId: this.portal.courseId }));
  }

  public presentPopoverActions(event: MouseEvent, material: MaterialItemBo): void {
    this.popoverBoxService.openPanel(event, [
      {
        faIcon: ['fas', 'trash'],
        visible: true,
        label: 'Delete',
        handler: () => this.confirmDelete.ask('Material', material.title, () =>
          this.store.dispatch(MaterialActions.deleteMaterial({
            id: material.id,
            courseId: this.portal.courseId
          }))
        )
      }
    ]);
  }
}
