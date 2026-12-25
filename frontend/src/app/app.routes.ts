import { Routes } from '@angular/router';

import { coursePagesRoutes } from './course-pages/course-pages.routes';
import { AdminLoginPage } from './login-page/login-admin-page/admin-login.page';
import { StudentLoginPage } from './login-page/login-student-page/student-login.page';
import { AccountSettingsPage } from './portal-admin/account-settings-page/account-settings.page';
import { AdminsPage } from './portal-admin/admins-page/admins.page';
import { CoursesPage } from './portal-admin/courses-page/courses.page';
import { DashboardPage } from './portal-admin/dashboard-page/dashboard.page';
import { EditAdminPage } from './portal-admin/edit-admin-page/edit-admin.page';
import { EditCoursePage } from './portal-admin/edit-course-page/edit-course.page';
import { EditFacultyPage } from './portal-admin/edit-faculty-page/edit-faculty.page';
import { EditMajorPage } from './portal-admin/edit-major-page/edit-major.page';
import { EditStudentPage } from './portal-admin/edit-student-page/edit-student.page';
import { FacultyPage } from './portal-admin/faculty-page/faculty.page';
import { MajorDetailsPage } from './portal-admin/major-details-page/major-details.page';
import { MajorPage } from './portal-admin/majors-page/major.page';
import { PortalAdminPage } from './portal-admin/portal-admin-page.component';
import { StudentsPage } from './portal-admin/students-page/students.page';
import { CheckEmailPage } from './reigister-page/check-email-page/check-email.page';
import { RegisterPage } from './reigister-page/register.page';
import { VerifyEmailPage } from './reigister-page/verify-email-page/verify-email.page';
import { ResetPasswordPage } from './reset-password-page/reset-password.page';
import { requireLogin } from './shared/login.guard';
import { StudentCoursesPage } from './student/courses/student-courses.page';
import { ForgotEmailResultPage } from './student/forget-email-result/forgot-email-result.page';
import { StudentAccountSettingsPage } from './student/student-account-settings-page/student-account-settings.page';
import { StudentDashboardPage } from './student/student-dashboard/student-dashboard.page';
import { StudentsPageComponent } from './student/students-page.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: StudentLoginPage },
  { path: 'admin-@-access', component: AdminLoginPage },
  { path: 'register', component: RegisterPage },
  { path: 'check-email', component: CheckEmailPage },
  { path: 'verify-email', component: VerifyEmailPage },
  { path: 'reset-password', component: ResetPasswordPage },
  { path: 'forgot-email-result', component: ForgotEmailResultPage },
  {
    path: 'students/:universityId',
    component: StudentsPageComponent,
    canActivate: [requireLogin('/login')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: StudentDashboardPage },
      { path: 'courses', component: StudentCoursesPage },
      { path: 'account-settings', component: StudentAccountSettingsPage },
      ...coursePagesRoutes
    ]
  },
  { path: 'students/:universityId/announcements', component: StudentDashboardPage },
  {
    path: 'admin/:id',
    component: PortalAdminPage,
    canActivate: [requireLogin('/admin-@-access')],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardPage },
      { path: 'account-settings', component: AccountSettingsPage },
      { path: 'admins', component: AdminsPage },
      { path: 'add-new-admin', component: EditAdminPage },
      { path: ':adminId/edit-admin', component: EditAdminPage },
      { path: 'students', component: StudentsPage },
      { path: 'add-new-student', component: EditStudentPage },
      { path: ':studentId/edit-student', component: EditStudentPage },
      { path: 'faculties', component: FacultyPage },
      { path: 'add-new-faculty', component: EditFacultyPage },
      { path: ':facultyId/edit-faculty', component: EditFacultyPage },
      { path: 'majors', component: MajorPage },
      { path: 'add-new-major', component: EditMajorPage },
      { path: ':majorId/edit-major', component: EditMajorPage },
      { path: ':majorId/details', component: MajorDetailsPage },
      { path: ':majorId/add-new-course', component: EditCoursePage },
      { path: 'courses', component: CoursesPage },
      { path: 'add-new-course', component: EditCoursePage },
      { path: ':courseId/edit-course', component: EditCoursePage },
      ...coursePagesRoutes,
      // Old addresses, kept so existing links still work.
      { path: ':courseId/materials', redirectTo: 'courses/:courseId/materials' },
      {
        path: 'courses/:courseId/announcement-details/:announcementId',
        redirectTo: 'courses/:courseId/announcements/:announcementId'
      }
    ]
  }
];
