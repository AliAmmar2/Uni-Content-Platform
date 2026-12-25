import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  const sentToken = (url: string): string | null => {
    TestBed.inject(HttpClient).get(url).subscribe();
    return TestBed.inject(HttpTestingController).expectOne(url).request.headers.get('Authorization');
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()]
    });
    localStorage.setItem('accessToken', 'abc');
  });

  afterEach(() => localStorage.clear());

  it('sends the token to our API', () => {
    expect(sentToken(`${environment.apiUrl}/students/me`)).toBe('Bearer abc');
  });

  it('never sends the token to file storage or look-alike hosts', () => {
    expect(sentToken('https://project.supabase.co/storage/v1/upload')).toBeNull();
    expect(sentToken(`${environment.apiUrl}.evil.test/x`)).toBeNull();
  });

  it('sends nothing when signed out', () => {
    localStorage.clear();
    expect(sentToken(`${environment.apiUrl}/auth/login`)).toBeNull();
  });
});
