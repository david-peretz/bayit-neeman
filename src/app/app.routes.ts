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
    path: 'proposal',
    title: 'הצעת שידוך · בית נאמן',
    loadComponent: () => import('./pages/proposal-view/proposal-view').then(m => m.ProposalViewPage),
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
    path: 'admin/proposals',
    title: 'הצעות · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/proposals').then(m => m.Proposals),
  },
  {
    path: 'admin/proposals/:pid',
    title: 'הצעת שידוך · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/proposal').then(m => m.ProposalPage),
  },
  {
    path: 'admin/new',
    title: 'כרטיס חדש · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/card-form').then(m => m.CardForm),
  },
  {
    path: 'admin/:id/propose',
    title: 'הצעה חדשה · בית נאמן',
    canActivate: [shadchanGuard],
    loadComponent: () => import('./admin/propose').then(m => m.Propose),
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
