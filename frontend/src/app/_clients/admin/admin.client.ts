import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

import { AdminModel } from './models/admin.model';
import { AdminDetailsModel } from './models/admin-details.model';
import { CreateAdminFormGroupInterface } from '../../portal-admin/interfaces/create-admin-form-group.interface';
import { UpdateAdminFormGroupInterface } from '../../portal-admin/interfaces/update-admin-form-group.interface';

@Injectable({ providedIn: 'root' })
export class AdminClient {

  private readonly API_URL = `${environment.apiUrl}/admins`;

  constructor(private http: HttpClient) {}

  public getMe(): Observable<AdminDetailsModel> {
    return this.http.get<AdminDetailsModel>(
      `${this.API_URL}/me`
    );
  }

  public getAdmins(): Observable<Array<AdminModel>> {
    return this.http.get<Array<AdminModel>>(
      this.API_URL
    );
  }

  public getAdminById(adminId: string): Observable<AdminDetailsModel> {
    return this.http.get<AdminDetailsModel>(
      `${this.API_URL}/${adminId}`
    );
  }

  public createAdmin(admin: CreateAdminFormGroupInterface): Observable<any> {
    return this.http.post(this.API_URL, admin);
  }

  public updateAdmin(adminId: string, admin: UpdateAdminFormGroupInterface): Observable<any> {
    return this.http.put(`${this.API_URL}/${adminId}`, admin);
  }

  public deleteAdmin(adminId: string): Observable<any> {
    return this.http.delete(`${this.API_URL}/${adminId}`);
  }
}

