import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CourseModel } from './models/course.model';
import { CourseDetailsModel } from './models/course-details.model';
import { CourseForUpdateDto } from '../../courses/dtos/course-for-update.dto';
import { CourseForCreationDto } from '../../courses/dtos/course-for-creation.dto';

@Injectable({ providedIn: 'root' })
export class CourseClient {

  private readonly API_URL = `${environment.apiUrl}/courses`;

  constructor(private http: HttpClient) {
  }

  public getAllCoursesFiltered(params?: {
    major?: string;
    academicYear?: number;
    calendarYear?: number;
  }): Observable<CourseModel[]> {

    return this.http.get<CourseModel[]>(
      this.API_URL,
      {
        params: params as any
      }
    );
  }

  public getAllCourses(): Observable<CourseModel[]> {
    return this.http.get<CourseModel[]>(
      `${this.API_URL}/all`
    );
  }

  public getCoursesByMajor(majorId: string): Observable<CourseModel[]> {
    return this.http.get<CourseModel[]>(
      `${this.API_URL}/by-major/${majorId}`
    );
  }

  public getMyMajorCourses(): Observable<CourseModel[]> {
    return this.http.get<CourseModel[]>(
      `${this.API_URL}/my-major`
    );
  }

  public getCourseById(id: string): Observable<CourseDetailsModel> {
    return this.http.get<CourseDetailsModel>(
      `${this.API_URL}/${id}`
    );
  }

  public createCourse(dto: CourseForCreationDto): Observable<any> {
    return this.http.post(
      this.API_URL,
      dto
    );
  }

  public updateCourse(id: string, dto: CourseForUpdateDto): Observable<any> {
    return this.http.put(
      `${this.API_URL}/${id}`,
      dto
    );
  }

  public deleteCourse(id: string): Observable<any> {
    return this.http.delete(
      `${this.API_URL}/${id}`
    );
  }

  public getCourseMaterials(courseId: string): Observable<any> {
    return this.http.get(
      `${this.API_URL}/${courseId}/materials`
    );
  }
}
