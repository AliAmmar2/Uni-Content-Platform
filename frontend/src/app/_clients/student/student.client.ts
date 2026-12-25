import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StudentModel } from './models/student.model';
import { UpdatePasswordFormInterface } from '../../login-page/interface/update-password-form.interface';

@Injectable({ providedIn: 'root' })
export class StudentClient {

  private readonly API_URL = `${environment.apiUrl}/students`;

  constructor(private http: HttpClient) {
  }

  public getMe(): Observable<StudentModel> {
    return this.http.get<StudentModel>(
      `${this.API_URL}/me`
    );
  }

  public getStudents(): Observable<Array<StudentModel>> {
    return this.http.get<Array<StudentModel>>(
      this.API_URL
    );
  }

  public getStudentById(id: string): Observable<StudentModel> {
    return this.http.get<StudentModel>(
      `${this.API_URL}/${id}`
    );
  }

  public createStudent(student: any): Observable<any> {
    return this.http.post(
      this.API_URL,
      student
    );
  }

  public updateStudent(
    id: string,
    student: any
  ): Observable<any> {
    return this.http.put(
      `${this.API_URL}/${id}`,
      student
    );
  }

  public deleteStudent(id: string): Observable<any> {
    return this.http.delete(
      `${this.API_URL}/${id}`
    );
  }

  public updatePasswordBySuperAdmin(id: string,
                                    payload: {
                                      superAdminPassword: string;
                                      newPassword: string;
                                    }
  ): Observable<any> {
    return this.http.put(
      `${this.API_URL}/${id}/password-by-super-admin`,
      payload
    );
  }

  public updatePassword(updateFormValue: UpdatePasswordFormInterface): Observable<any> {
    return this.http.put(`${this.API_URL}/me/password`,
      updateFormValue);
  }

 public forgotPassword(universityEmail: string): Observable<any> {
  return this.http.post(
    `${environment.apiUrl}/auth/forgot-password`,
    {
      universityEmail
    }
  );
}

public resetPassword(payload: { token: string; password: string }) {
  return this.http.post(
    `${environment.apiUrl}/auth/reset-password`,
    payload
  );
}

  public getEmailByUniversityId(universityId: string) {
    return this.http.post<{ email: string }>(
      `${environment.apiUrl}/students/email-by-university-id`,
      { universityId }
    );
  }
}

