import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MajorModel } from './models/major-item.model';
import { MajorDetailsModel } from './models/major-details.model';
import { environment } from '../../../environments/environment';
@Injectable({ providedIn: 'root' })
export class MajorClient {

  private readonly API_URL = `${environment.apiUrl}/majors`;

  constructor(private http: HttpClient) {
  }

  public getMajorsByFaculty(facultyId: string): Observable<MajorModel[]> {
    return this.http.get<MajorModel[]>(
      `${this.API_URL}/faculty/${facultyId}`
    );
  }


  public getMajors(): Observable<MajorModel[]> {
    return this.http.get<MajorModel[]>(
      this.API_URL
    );
  }

  public getMajorById(id: string): Observable<MajorDetailsModel> {
    return this.http.get<MajorDetailsModel>(
      `${this.API_URL}/${id}`
    );
  }

  public createMajor(dto: any): Observable<any> {
    return this.http.post(
      this.API_URL,
      dto
    );
  }

  public updateMajor(id: string, dto: any): Observable<any> {
    return this.http.put(
      `${this.API_URL}/${id}`,
      dto
    );
  }

  public deleteMajor(id: string): Observable<any> {
    return this.http.delete(
      `${this.API_URL}/${id}`
    );
  }
}
