import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { LetDirective } from '@ngrx/component';
import { Store } from '@ngrx/store';
import { ToastrService } from 'ngx-toastr';

import { COURSE_ANNOUNCEMENT_DETAILS_KEY } from '../courses-announcements/+state/course-announcement-details.reducer';
import { CourseAnnouncementActions } from '../courses-announcements/+state/courses-announcement.action';
import { selectCourseAnnouncementDetails } from '../courses-announcements/+state/courses.selector';
import { CoursePortal } from './course-portal';

@Component({
  imports: [CommonModule, FontAwesomeModule, LetDirective],
  providers: [CoursePortal],
  templateUrl: './course-announcement-details.page.html',
  styleUrl: './course-announcement-details.page.scss'
})
export class CourseAnnouncementDetailsPage implements OnInit {
  private readonly store = inject(Store);
  private readonly toastr = inject(ToastrService);
  protected readonly portal = inject(CoursePortal);

  protected readonly COURSE_ANNOUNCEMENT_DETAILS_KEY = COURSE_ANNOUNCEMENT_DETAILS_KEY;
  public readonly announcementDetailsSelected$ = this.store.select(selectCourseAnnouncementDetails);

  ngOnInit(): void {
    this.store.dispatch(CourseAnnouncementActions.loadCourseAnnouncementDetails({
      announcementId: this.portal.announcementId
    }));
  }

  public async downloadImage(imageUrl: string, filename?: string): Promise<void> {
    try {
      this.toastr.success('Image download started successfully', 'Download Started');

      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch image');
      }

      const blobUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename || 'announcement-image';
      link.click();
      URL.revokeObjectURL(blobUrl);
    } catch (error) {
      console.error('DOWNLOAD IMAGE ERROR:', error);
      this.toastr.error('Failed to download image', 'Download Failed', { timeOut: 4000 });
    }
  }
}
