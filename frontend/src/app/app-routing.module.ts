import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';

const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  {
    path: 'panel-padre',
    loadChildren: () => import('./components/panel-padre/panel-padre.module').then(m => m.PanelPadreModule),
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'padre' }
  },
  {
    path: 'panel-hijo',
    loadChildren: () => import('./components/panel-hijo/panel-hijo.module').then(m => m.PanelHijoModule),
    canActivate: [AuthGuard, RoleGuard],
    data: { role: 'hijo' }
  },
  {
    path: 'panel-admin',
    loadChildren: () => import('./components/panel-admin/panel-admin.module').then(m => m.PanelAdminModule),
    canActivate: [AuthGuard]
  },
  { path: '**', redirectTo: '/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { enableTracing: false })],
  exports: [RouterModule]
})
export class AppRoutingModule { }


