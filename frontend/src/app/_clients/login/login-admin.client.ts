import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { LoginAdminFormInterface } from '../../login-page/interface/login-admin-form.interface';
import { UpdatePasswordFormInterface } from '../../login-page/interface/update-password-form.interface';
import { environment } from '../../../environments/environment';
@Injectable({ providedIn: 'root' })

export class LoginAdminClient {
  private readonly API_URL = `${environment.apiUrl}/admin`;

  public login(loginFormValue: LoginAdminFormInterface): Observable<any> {
    return this.http.post(`${this.API_URL}/login`, loginFormValue);
  }

  public updatePassword(updateFormValue: UpdatePasswordFormInterface): Observable<any> {
    return this.http.put(`${this.API_URL}/update-password`,
      updateFormValue);
  }

  constructor(private http: HttpClient) {
  }
}
