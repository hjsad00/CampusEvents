import { Routes } from '@angular/router';
import { adminRedirectGuard } from './core/guards/admin-redirect.guard';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    canActivate: [adminRedirectGuard],
    loadComponent: () =>
      import('./features/public/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'about',
    data: { section: 'about' },
    loadComponent: () =>
      import('./features/public/info-page/info-page.component').then((m) => m.InfoPageComponent),
  },
  {
    path: 'how-it-works',
    data: { section: 'how-it-works' },
    loadComponent: () =>
      import('./features/public/info-page/info-page.component').then((m) => m.InfoPageComponent),
  },
  {
    path: 'benefits',
    data: { section: 'benefits' },
    loadComponent: () =>
      import('./features/public/info-page/info-page.component').then((m) => m.InfoPageComponent),
  },
  {
    path: 'faq',
    data: { section: 'faq' },
    loadComponent: () =>
      import('./features/public/info-page/info-page.component').then((m) => m.InfoPageComponent),
  },
  {
    path: 'contact',
    data: { section: 'contact' },
    loadComponent: () =>
      import('./features/public/info-page/info-page.component').then((m) => m.InfoPageComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/public/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'signup',
    data: { mode: 'signup' },
    loadComponent: () =>
      import('./features/public/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'register',
    data: { mode: 'signup' },
    loadComponent: () =>
      import('./features/public/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'events',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/student/events-list/events-list.component').then(
        (m) => m.EventsListComponent
      ),
  },
  {
    path: 'events/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/student/event-detail/event-detail.component').then(
        (m) => m.EventDetailComponent
      ),
  },
  {
    path: 'clubs',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/public/clubs-list/clubs-list.component').then(
        (m) => m.ClubsListComponent
      ),
  },
  {
    path: 'clubs/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/public/club-detail/club-detail.component').then(
        (m) => m.ClubDetailComponent
      ),
  },
  {
    path: 'venues',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/public/venues-list/venues-list.component').then(
        (m) => m.VenuesListComponent
      ),
  },
  {
    path: 'venues/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/public/venue-detail/venue-detail.component').then(
        (m) => m.VenueDetailComponent
      ),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/public/profile/profile.component').then(
        (m) => m.ProfileComponent
      ),
  },
  {
    path: 'student',
    canActivate: [authGuard],
    children: [
      {
        path: 'registrations',
        loadComponent: () =>
          import('./features/student/my-registrations/my-registrations.component').then(
            (m) => m.MyRegistrationsComponent
          ),
      },
      {
        path: 'tickets',
        loadComponent: () =>
          import('./features/student/my-tickets/my-tickets.component').then(
            (m) => m.MyTicketsComponent
          ),
      },
      { path: '', redirectTo: 'registrations', pathMatch: 'full' },
    ],
  },
  {
    path: 'club',
    canActivate: [roleGuard(['club_manager', 'manager', 'admin'])],
    loadComponent: () =>
      import('./features/club/club-dashboard/club-dashboard.component').then(
        (m) => m.ClubDashboardComponent
      ),
  },
  {
    path: 'admin',
    canActivate: [roleGuard(['admin'])],
    loadComponent: () =>
      import('./features/admin/admin-dashboard/admin-dashboard.component').then(
        (m) => m.AdminDashboardComponent
      ),
  },
  {
    path: 'ml',
    canActivate: [roleGuard(['admin'])],
    loadComponent: () =>
      import('./features/ml/ml-dashboard/ml-dashboard.component').then(
        (m) => m.MlDashboardComponent
      ),
  },
  {
    path: '403',
    loadComponent: () =>
      import('./features/public/forbidden/forbidden.component').then(
        (m) => m.ForbiddenComponent
      ),
  },
  {
    path: '404',
    loadComponent: () =>
      import('./features/public/not-found/not-found.component').then(
        (m) => m.NotFoundComponent
      ),
  },
  { path: '**', redirectTo: '404' },
];
