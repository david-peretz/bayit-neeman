import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DataService } from './data.service';

/** מסכי הניהול פתוחים רק לשדכן מחובר ומורשה. ההגנה האמיתית על הנתונים היא ב-RLS במסד. */
export const shadchanGuard: CanActivateFn = async () => {
  const data = inject(DataService);
  const router = inject(Router);
  return (await data.currentShadchan()) ? true : router.createUrlTree(['/admin/login']);
};
