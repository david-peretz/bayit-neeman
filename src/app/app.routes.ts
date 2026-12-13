import { Routes } from '@angular/router';
import { shadchanGuard } from './core/shadchan.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/landing/landing').then(m => m.Landing) },
  {
    path: 'register',
    title: 'הרשמה · בית נאמן',
    loadComponent: () => import('./pages/register/register').then(m => m.Register),
  },
  {
    path: 'my-card',
    title: 'הכרטיס שלי · בית נאמן',
    data: { mode: 'edit' },
    loadComponent: () => import('./pages/register/register').then(m => m.Register),
  },
  {
    path: 'thanks',
    title: 'הטופס התקבל · בית נאמן',
    loadComponent: () => import('./pages/thanks/thanks').then(m => m.Thanks),
  },
  {
    path: 'admin/login',
    title: 'כניסת שדכנים · בית נאמן',
    loadComponent: () => import('./admin/login').then(m => m.Login),
  },
  {
    path: 'admin',
    title: 'הנרשמים · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/list').then(m => m.List),
  },
  {
    path: 'admin/new',
    title: 'כרטיס חדש · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/card-form').then(m => m.CardForm),
  },
  {
    path: 'admin/:id/edit',
    title: 'עריכת כרטיס · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/card-form').then(m => m.CardForm),
  },
  {
    path: 'admin/:id',
    title: 'כרטיס · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/detail').then(m => m.Detail),
  },
  { path: '**', redirectTo: '' },
];
