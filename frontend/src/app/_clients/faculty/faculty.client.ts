import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FacultyModel } from './models/faculty.model';
import { CreateFacultyFormGroupInterface } from '../../faculty/interfaces/create-faculty-form-group.interface';
import { FacultyDetailsModel } from './models/faculty-details.model';

@Injectable({ providedIn: 'root' })
export class FacultyClient {

  private readonly API_URL = `${environment.apiUrl}/faculties`;

  constructor(private http: HttpClient) {}


  public getFaculties(): Observable<Array<FacultyModel>> {
    return this.http.get<Array<FacultyModel>>(
      this.API_URL
    );
  }

  public createFaculty(
    faculty: CreateFacultyFormGroupInterface
  ): Observable<any> {
    return this.http.post(
      this.API_URL,
      faculty
    );
  }

  public getFacultyById(facultyId: string): Observable<FacultyDetailsModel> {
    return this.http.get<FacultyDetailsModel>(
      `${this.API_URL}/${facultyId}`
    );
  }

  public updateFaculty(
    facultyId: string,
    faculty: CreateFacultyFormGroupInterface
  ): Observable<any> {
    return this.http.put(
      `${this.API_URL}/${facultyId}`,
      faculty
    );
  }

  public deleteFaculty(facultyId: string): Observable<any> {
    return this.http.delete(
      `${this.API_URL}/${facultyId}`
    );
  }
}
