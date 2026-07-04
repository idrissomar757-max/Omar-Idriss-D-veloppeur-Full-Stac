import { Routes } from '@angular/router';
import { HomePage } from './pages/home/home.page';
import { ProjectDetailsPage } from './pages/project-details/project-details.page';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'home',
  },
  {
    path: 'home',
    component: HomePage,
  },
  {
    path: 'projects/:slug',
    component: ProjectDetailsPage,
  },
  {
    path: '**',
    redirectTo: 'home',
  },
];
