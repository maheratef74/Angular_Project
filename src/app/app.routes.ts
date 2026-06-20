import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layouts/auth-layout/auth-layout.component').then(m => m.AuthLayoutComponent),
    children: [
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full'
      },
      {
        path: 'login',
        loadComponent: () => import('./features/auth/pages/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/pages/register/register.component').then(m => m.RegisterComponent)
      }
    ]
  },

  {
    path: '',
    loadComponent: () => import('./layouts/main-layout/main-layout.component').then(m => m.MainLayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/dashboard/pages/dashboard-page/dashboard-page.component').then(m => m.DashboardPageComponent)
      },
      {
        path: 'admin/products',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/admin-products/admin-products.component').then(m => m.AdminProductsComponent)
      },
      {
        path: 'admin/categories',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/admin-categories/admin-categories.component').then(m => m.AdminCategoriesComponent)
      },
      {
        path: 'admin/orders',
        canActivate: [adminGuard],
        loadComponent: () => import('./features/admin/pages/admin-orders/admin-orders.component').then(m => m.AdminOrdersComponent)
      }
    ]
  },

  {
    path: '**',
    redirectTo: 'login'
  }
];
