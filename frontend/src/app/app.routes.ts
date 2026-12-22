import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/auth.guard';
import { LayoutComponent } from './layout/layout.component';
import { LoginComponent } from './pages/login/login.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { ProjectsComponent } from './pages/projects/projects.component';
import { ProjectDetailComponent } from './pages/project-detail/project-detail.component';
import { ProductionComponent } from './pages/production/production.component';
import { SupplyChainComponent } from './pages/supply-chain/supply-chain.component';
import { QualityComponent } from './pages/quality/quality.component';
import { AfterSalesComponent } from './pages/after-sales/after-sales.component';
import { NotificationsComponent } from './pages/notifications/notifications.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'projects', component: ProjectsComponent },
      { path: 'projects/:id', component: ProjectDetailComponent },
      {
        path: 'production',
        component: ProductionComponent,
        canActivate: [roleGuard('admin', 'planner', 'quality')],
      },
      {
        path: 'supply-chain',
        component: SupplyChainComponent,
        canActivate: [roleGuard('admin', 'planner', 'service', 'customer')],
      },
      {
        path: 'quality',
        component: QualityComponent,
        canActivate: [roleGuard('admin', 'quality', 'planner', 'customer')],
      },
      {
        path: 'after-sales',
        component: AfterSalesComponent,
        canActivate: [roleGuard('admin', 'service', 'customer')],
      },
      { path: 'notifications', component: NotificationsComponent },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
