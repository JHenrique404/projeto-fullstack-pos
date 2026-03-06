import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './auth/auth.guard';
import { FinanceiroComponent } from './financeiro/financeiro.component';
import { LoginComponent } from './login/login.component';

const routes: Routes = [
  { path: '', redirectTo: 'financeiro', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'financeiro', component: FinanceiroComponent, canActivate: [AuthGuard] },
  { path: '**', redirectTo: 'financeiro' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
