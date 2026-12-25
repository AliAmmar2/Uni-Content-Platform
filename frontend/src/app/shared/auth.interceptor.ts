import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

// Adds the login token to requests for our API only, so it is never sent to file storage.
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = localStorage.getItem('accessToken');

  if (!token || !request.url.startsWith(`${environment.apiUrl}/`)) {
    return next(request);
  }

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
