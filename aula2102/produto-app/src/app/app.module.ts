import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AuthInterceptor } from './auth/auth.interceptor';
import { FinanceiroComponent } from './financeiro/financeiro.component';
import { FinanceiroFormComponent } from './financeiro-form/financeiro-form.component';
import { FinanceiroListaComponent } from './financeiro-lista/financeiro-lista.component';
import { FinanceiroSaldoComponent } from './financeiro-saldo/financeiro-saldo.component';
import { LoginComponent } from './login/login.component';

@NgModule({
  declarations: [
    AppComponent,
    FinanceiroComponent,
    FinanceiroFormComponent,
    FinanceiroListaComponent,
    FinanceiroSaldoComponent,
    LoginComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    FormsModule,
    AppRoutingModule
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
