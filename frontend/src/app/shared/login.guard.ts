import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const requireLogin = (loginUrl: string): CanActivateFn => () =>
  !!localStorage.getItem('accessToken') || inject(Router).parseUrl(loginUrl);
