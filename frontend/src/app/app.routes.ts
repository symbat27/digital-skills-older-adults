import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Assessment } from './pages/assessment/assessment';
import { Dashboard } from './pages/dashboard/dashboard';
import { Lessons } from './pages/lessons/lessons';
import { Progress } from './pages/progress/progress';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'assessment', component: Assessment },
  { path: 'dashboard', component: Dashboard },
  { path: 'lessons', component: Lessons },
  { path: 'progress', component: Progress },
  { path: '**', redirectTo: 'login' }
];