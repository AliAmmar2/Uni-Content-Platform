import { Routes } from '@angular/router';

import { ApprovedMaterialsPage } from './approved-materials.page';
import { CourseAnnouncementDetailsPage } from './course-announcement-details.page';
import { CourseAnnouncementsPage } from './course-announcements.page';
import { EditCourseAnnouncementPage } from './edit-course-announcement.page';
import { PendingMaterialsPage } from './pending-materials.page';
import { UploadMaterialPage } from './upload-material.page';

// Used by both the admin and the student portal.
export const coursePagesRoutes: Routes = [
  { path: 'courses/:courseId/materials', component: ApprovedMaterialsPage },
  { path: 'courses/:courseId/upload-material', component: UploadMaterialPage },
  { path: 'courses/:courseId/pending-materials', component: PendingMaterialsPage },
  { path: 'courses/:courseId/announcements', component: CourseAnnouncementsPage },
  { path: 'courses/:courseId/announcements/create', component: EditCourseAnnouncementPage },
  { path: 'courses/:courseId/announcements/edit/:announcementId', component: EditCourseAnnouncementPage },
  { path: 'courses/:courseId/announcements/:announcementId', component: CourseAnnouncementDetailsPage }
];
