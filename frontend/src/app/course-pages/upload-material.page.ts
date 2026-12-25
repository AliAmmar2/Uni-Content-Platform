import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';

import { MaterialActions } from '../material/+state/material.action';
import { MaterialStatusEnum } from '../material/+state/enums/material-status.enum';
import { selectMaterialDetails } from '../material/+state/material.selector';
import { CoursePortal } from './course-portal';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

@Component({
  imports: [CommonModule, ReactiveFormsModule, FaIconComponent],
  providers: [CoursePortal],
  templateUrl: './upload-material.page.html',
  styleUrl: './upload-material.page.scss'
})
export class UploadMaterialPage {
  private readonly store = inject(Store);
  private readonly toastr = inject(ToastrService);
  private readonly portal = inject(CoursePortal);

  public selectedFile: File | null = null;
  public isDragOver = false;
  public isUploading = false;

  public readonly materialForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true })
  });

  constructor() {
    this.store.select(selectMaterialDetails).pipe(takeUntilDestroyed()).subscribe(state => {
      switch (state?.status) {
        case MaterialStatusEnum.uploadLoading:
          this.isUploading = true;
          this.materialForm.disable({ emitEvent: false });
          this.toastr.clear();
          this.toastr.info('Please wait while your material is uploading.', 'Upload in progress', {
            closeButton: false,
            disableTimeOut: true
          });
          break;

        case MaterialStatusEnum.uploadSuccess:
          this.finishUpload();
          this.toastr.success(
            this.portal.canManage()
              ? 'Material uploaded successfully'
              : 'Your upload request was sent successfully. The material will appear after it is reviewed and approved.',
            'Success',
            { timeOut: 4000 }
          );
          this.store.dispatch(MaterialActions.resetMaterialState());
          this.goBackToMaterials();
          break;

        case MaterialStatusEnum.uploadFailure:
          this.finishUpload();
          this.toastr.error('Failed to upload material', 'Error');
          this.store.dispatch(MaterialActions.resetMaterialState());
          break;
      }
    });
  }

  private finishUpload(): void {
    this.isUploading = false;
    this.materialForm.enable({ emitEvent: false });
    this.toastr.clear();
  }

  public onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.setSelectedFile(input.files?.[0]);
    input.value = '';
  }

  public onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = !this.isUploading;
  }

  public onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
  }

  public onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver = false;
    this.setSelectedFile(event.dataTransfer?.files?.[0]);
  }

  private setSelectedFile(file: File | undefined): void {
    if (!file || this.isUploading) {
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      this.selectedFile = null;
      this.toastr.clear();
      this.toastr.error('Maximum file size is 50MB', 'File Too Large');
      return;
    }

    this.selectedFile = file;
  }

  public uploadMaterial(): void {
    if (this.isUploading) {
      return;
    }

    if (this.materialForm.invalid || !this.selectedFile) {
      this.materialForm.markAllAsTouched();
      return;
    }

    this.store.dispatch(MaterialActions.uploadMaterial({
      material: {
        ...this.materialForm.getRawValue(),
        courseId: this.portal.courseId,
        file: this.selectedFile
      }
    }));
  }

  public cancelUpload(): void {
    this.store.dispatch(MaterialActions.cancelUploadMaterial());
    this.finishUpload();
    this.toastr.info('Upload cancelled', 'Cancelled', { timeOut: 2500 });
  }

  public cancel(): void {
    if (this.isUploading) {
      this.cancelUpload();
    } else {
      this.goBackToMaterials();
    }
  }

  public goBackToMaterials(): void {
    if (!this.isUploading) {
      this.portal.goToCoursePage('materials');
    }
  }
}
