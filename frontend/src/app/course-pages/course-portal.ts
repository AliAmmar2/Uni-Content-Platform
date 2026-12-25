import { inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { map, of } from 'rxjs';

import { selectStudentDetails } from '../student/+state/student.selector';
import { LOGGED_IN_STUDENT_KEY } from '../student/+state/student-details.reducer';

/**
 * Lets one course page serve both portals: /admin/:id/courses/... and
 * /students/:universityId/courses/... Provided by each course page.
 */
@Injectable()
export class CoursePortal {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute).snapshot;

  private readonly universityId = this.route.parent?.paramMap.get('universityId');
  private readonly root = this.universityId
    ? ['/students', this.universityId]
    : ['/admin', this.route.parent?.paramMap.get('id')];

  public readonly courseId = this.route.paramMap.get('courseId');
  public readonly announcementId = this.route.paramMap.get('announcementId');

  // Admins and moderators. This only hides buttons; the server enforces the rule.
  public readonly canManage = toSignal(
    this.universityId
      ? inject(Store).select(selectStudentDetails).pipe(
          map(state => state?.[LOGGED_IN_STUDENT_KEY]?.role === 'MODERATOR')
        )
      : of(true),
    { initialValue: false }
  );

  public goToCourses(): void {
    void this.router.navigate([...this.root, 'courses']);
  }

  public goToCoursePage(...path: string[]): void {
    void this.router.navigate([...this.root, 'courses', this.courseId, ...path]);
  }
}
