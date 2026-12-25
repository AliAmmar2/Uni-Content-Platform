import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';
import { map, switchMap } from 'rxjs';

import { COURSE_ANNOUNCEMENT_DETAILS_KEY } from '../courses-announcements/+state/course-announcement-details.reducer';
import { CourseAnnouncementActions } from '../courses-announcements/+state/courses-announcement.action';
import { selectCourseAnnouncementDetails } from '../courses-announcements/+state/courses.selector';
import { CourseAnnouncementStatusEnum } from '../courses-announcements/+state/enums/course-announcement-status.enum';
import {
  CreateCourseAnnouncementFormGroupInterface
} from '../courses-announcements/interfaces/create-course-announcement-form-group.interface';
import { CoursesAnnouncementsService } from '../courses-announcements/service/course-announcement.service';
import { CoursePortal } from './course-portal';

@Component({
  imports: [CommonModule, ReactiveFormsModule, FontAwesomeModule],
  providers: [CoursePortal],
  templateUrl: './edit-course-announcement.page.html',
  styleUrl: './edit-course-announcement.page.scss'
})
export class EditCourseAnnouncementPage implements OnInit {
  private readonly store = inject(Store);
  private readonly toastr = inject(ToastrService);
  private readonly announcementsService = inject(CoursesAnnouncementsService);
  protected readonly portal = inject(CoursePortal);

  public readonly isEditMode = !!this.portal.announcementId;
  public readonly announcementForm = new FormGroup({
    title: new FormControl('', Validators.required),
    content: new FormControl('', Validators.required)
  });

  public selectedImage: File | null = null;
  public currentImageUrl: string | null = null;
  public currentImageName: string | null = null;
  public isSubmitting = false;

  constructor() {
    // Clears the result of an earlier save, which would otherwise close this page at once.
    this.store.dispatch(CourseAnnouncementActions.resetCourseAnnouncementState());

    this.store.select(selectCourseAnnouncementDetails).pipe(takeUntilDestroyed()).subscribe(state => {
      switch (state?.status) {
        case CourseAnnouncementStatusEnum.createSuccess:
        case CourseAnnouncementStatusEnum.updateSuccess:
          this.toastr.clear();
          this.toastr.success(
            `Announcement ${this.isEditMode ? 'updated' : 'created'} successfully`,
            'Success',
            { timeOut: 4000 }
          );
          this.goToAnnouncementsPage();
          break;

        case CourseAnnouncementStatusEnum.createFailure:
        case CourseAnnouncementStatusEnum.updateFailure:
          this.showError(state.error?.message || 'Something went wrong');
          break;

        case CourseAnnouncementStatusEnum.loadDetailsSuccess: {
          const announcement = state[COURSE_ANNOUNCEMENT_DETAILS_KEY];

          if (announcement?.id === this.portal.announcementId) {
            this.announcementForm.patchValue({ title: announcement.title, content: announcement.content });
            this.currentImageUrl = announcement.imageUrl || null;
            this.currentImageName = announcement.imageOriginalFilename || null;
          }
          break;
        }
      }
    });
  }

  ngOnInit(): void {
    if (this.isEditMode) {
      this.store.dispatch(CourseAnnouncementActions.loadCourseAnnouncementDetails({
        announcementId: this.portal.announcementId
      }));
    }
  }

  private showError(message: string): void {
    this.isSubmitting = false;
    this.toastr.clear();
    this.toastr.error(message, 'Error', { timeOut: 4000 });
  }

  public onImageSelected(event: Event): void {
    this.selectedImage = (event.target as HTMLInputElement).files?.[0] ?? this.selectedImage;
  }

  public onSubmit(): void {
    if (this.announcementForm.invalid || this.isSubmitting) {
      this.announcementForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;

    const { title, content } = this.announcementForm.value;
    const announcement = { title, content, courseId: this.portal.courseId };
    const image = this.selectedImage;

    if (!image) {
      this.save(announcement);
      return;
    }

    this.announcementsService.getImageUploadSignature(image.name, image.type, image.size).pipe(
      switchMap(({ signedUrl, imagePath }) =>
        this.announcementsService.uploadImageToSupabase(signedUrl, image).pipe(map(() => imagePath))
      )
    ).subscribe({
      next: imagePath => this.save({
        ...announcement,
        imagePath,
        imageMimeType: image.type,
        imageOriginalFilename: image.name
      }),
      error: () => this.showError('Image upload failed')
    });
  }

  private save(announcement: CreateCourseAnnouncementFormGroupInterface): void {
    this.store.dispatch(this.isEditMode
      ? CourseAnnouncementActions.updateCourseAnnouncement({
          announcementId: this.portal.announcementId,
          courseId: this.portal.courseId,
          announcement
        })
      : CourseAnnouncementActions.createCourseAnnouncement({ announcement })
    );
  }

  public goToAnnouncementsPage(): void {
    this.portal.goToCoursePage('announcements');
  }
}
