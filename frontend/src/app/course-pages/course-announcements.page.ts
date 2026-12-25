import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { LetDirective } from '@ngrx/component';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';

import { PopoverBoxService } from '../components/mat-pop-over-box/src';
import { COURSE_ANNOUNCEMENT_KEY } from '../courses-announcements/+state/course-announcement.reducer';
import { CourseAnnouncementActions } from '../courses-announcements/+state/courses-announcement.action';
import {
  selectAllCourseAnnouncements,
  selectCourseAnnouncementDetails
} from '../courses-announcements/+state/courses.selector';
import { CourseAnnouncementStatusEnum } from '../courses-announcements/+state/enums/course-announcement-status.enum';
import { CourseAnnouncementItemBo } from '../courses-announcements/bos/course-announcement-item.bo';
import { ConfirmDeleteService } from '../shared/confirm-delete.service';
import { getInitials } from '../shared/initials';
import { CoursePortal } from './course-portal';

@Component({
  imports: [DatePipe, LetDirective, FaIconComponent],
  providers: [CoursePortal],
  templateUrl: './course-announcements.page.html',
  styleUrl: './course-announcements.page.scss'
})
export class CourseAnnouncementsPage implements OnInit {
  private readonly store = inject(Store);
  private readonly toastr = inject(ToastrService);
  private readonly popoverBoxService = inject(PopoverBoxService);
  private readonly confirmDelete = inject(ConfirmDeleteService);
  protected readonly portal = inject(CoursePortal);

  protected readonly getInitials = getInitials;
  public readonly COURSE_ANNOUNCEMENT_KEY = COURSE_ANNOUNCEMENT_KEY;
  public readonly courseAnnouncementState$ = this.store.select(selectAllCourseAnnouncements);

  constructor() {
    this.store.select(selectCourseAnnouncementDetails).pipe(takeUntilDestroyed()).subscribe(state => {
      if (state?.status === CourseAnnouncementStatusEnum.deleteSuccess) {
        this.toastr.clear();
        this.toastr.success('Announcement deleted successfully', 'Success');
        this.store.dispatch(CourseAnnouncementActions.resetCourseAnnouncementState());
      }

      if (state?.status === CourseAnnouncementStatusEnum.deleteFailure) {
        this.toastr.clear();
        this.toastr.error(state.error?.message || 'Something went wrong', 'Error', { timeOut: 4000 });
        this.store.dispatch(CourseAnnouncementActions.resetCourseAnnouncementState());
      }
    });
  }

  ngOnInit(): void {
    this.store.dispatch(CourseAnnouncementActions.loadCourseAnnouncements({ courseId: this.portal.courseId }));
  }

  public createAnnouncement(): void {
    this.portal.goToCoursePage('announcements', 'create');
  }

  public viewDetails(id: string): void {
    this.portal.goToCoursePage('announcements', id);
  }

  public presentPopoverActions(event: MouseEvent, announcement: CourseAnnouncementItemBo): void {
    this.popoverBoxService.openPanel(event, [
      {
        faIcon: ['fas', 'edit'],
        visible: true,
        label: 'Edit',
        handler: () => this.portal.goToCoursePage('announcements', 'edit', announcement.id)
      },
      {
        faIcon: ['fas', 'trash'],
        visible: true,
        label: 'Delete',
        handler: () => this.confirmDelete.ask('Announcement', announcement.title, () =>
          this.store.dispatch(CourseAnnouncementActions.deleteCourseAnnouncement({
            announcementId: announcement.id,
            courseId: this.portal.courseId
          }))
        )
      }
    ]);
  }
}
