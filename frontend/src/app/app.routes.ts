import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    // Route principale — directement à '/' sans redirection
    path: '',
    loadComponent: () => import('./pages/home/home.page').then(m => m.HomePage),
  },
  {
    path: 'projects/:slug',
    loadComponent: () => import('./pages/project-details/project-details.page').then(m => m.ProjectDetailsPage),
  },
  {
    // 404 — page dédiée au lieu de redirection silencieuse
    path: '**',
    loadComponent: () => import('./pages/home/home.page').then(m => m.HomePage),
  },
];
