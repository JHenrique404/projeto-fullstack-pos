import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  modo: 'login' | 'cadastro' = 'login';
  carregando = false;
  erro = '';

  loginModel = {
    email: '',
    senha: '',
  };

  cadastroModel: {
    nome: string;
    email: string;
    senha: string;
  } = {
    nome: '',
    email: '',
    senha: '',
  };

  constructor(private readonly authService: AuthService, private readonly router: Router) {}

  alternarModo(modo: 'login' | 'cadastro'): void {
    this.modo = modo;
    this.erro = '';
  }

  entrar(): void {
    this.carregando = true;
    this.erro = '';

    this.authService.login(this.loginModel).subscribe({
      next: () => {
        this.carregando = false;
        this.router.navigate(['/financeiro']);
      },
      error: (err) => {
        this.carregando = false;
        this.erro = err?.error?.error ?? 'Erro ao realizar login';
      }
    });
  }

  cadastrar(): void {
    this.carregando = true;
    this.erro = '';

    this.authService.cadastrar(this.cadastroModel).subscribe({
      next: () => {
        this.carregando = false;
        this.router.navigate(['/financeiro']);
      },
      error: (err) => {
        this.carregando = false;
        this.erro = err?.error?.error ?? 'Erro ao cadastrar usuário';
      }
    });
  }
}
