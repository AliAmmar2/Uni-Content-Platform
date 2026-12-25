import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { LetDirective } from '@ngrx/component';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject, combineLatest, map } from 'rxjs';

import { MaterialActions } from '../material/+state/material.action';
import { MaterialStatusEnum } from '../material/+state/enums/material-status.enum';
import { selectAllPendingMaterials, selectMaterialDetails } from '../material/+state/material.selector';
import { MaterialItemBo } from '../material/bo/material-item.bo';
import { getInitials } from '../shared/initials';
import { CoursePortal } from './course-portal';
import { getFileType, isViewable, MaterialFiles, searchMaterials } from './material-files';

@Component({
  imports: [CommonModule, FaIconComponent, LetDirective],
  providers: [CoursePortal],
  templateUrl: './pending-materials.page.html',
  styleUrl: './pending-materials.page.scss'
})
export class PendingMaterialsPage implements OnInit {
  private readonly store = inject(Store);
  private readonly toastr = inject(ToastrService);
  protected readonly portal = inject(CoursePortal);
  protected readonly files = inject(MaterialFiles);

  protected readonly getFileType = getFileType;
  protected readonly isViewable = isViewable;
  protected readonly getInitials = getInitials;

  public readonly search$ = new BehaviorSubject('');
  public readonly filteredMaterials$ = combineLatest([
    this.store.select(selectAllPendingMaterials),
    this.search$
  ]).pipe(map(([materials, search]) => searchMaterials(materials, search)));

  constructor() {
    this.store.select(selectMaterialDetails).pipe(takeUntilDestroyed()).subscribe(state => {
      if (state?.status === MaterialStatusEnum.reviewSuccess) {
        this.toastr.clear();
        this.toastr.success('Material reviewed successfully', 'Success');
        this.store.dispatch(MaterialActions.resetMaterialState());
      }

      if (state?.status === MaterialStatusEnum.reviewFailure) {
        this.toastr.clear();
        this.toastr.error('Failed to review material', 'Error');
        this.store.dispatch(MaterialActions.resetMaterialState());
      }
    });
  }

  ngOnInit(): void {
    this.toastr.clear();
    this.store.dispatch(MaterialActions.loadPendingMaterialsByCourse({ courseId: this.portal.courseId }));
  }

  public approveMaterial(material: MaterialItemBo): void {
    this.store.dispatch(MaterialActions.reviewMaterial({
      id: material.id,
      courseId: this.portal.courseId,
      material: { approvalStatus: 'APPROVED' }
    }));
  }

  public rejectMaterial(material: MaterialItemBo): void {
    this.store.dispatch(MaterialActions.reviewMaterial({
      id: material.id,
      courseId: this.portal.courseId,
      material: { approvalStatus: 'REJECTED', rejectionReason: 'Rejected' }
    }));
  }
}
