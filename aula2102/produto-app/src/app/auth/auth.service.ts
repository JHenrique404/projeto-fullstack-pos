import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export type PlanoUsuario = 'normal' | 'pro';

export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  plano: PlanoUsuario;
}

interface AuthResponse {
  token: string;
  user: UsuarioAutenticado;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = environment.apiUrl;
  private readonly tokenKey = 'financeiro.token';

  private readonly usuarioSubject = new BehaviorSubject<UsuarioAutenticado | null>(null);
  readonly usuario$ = this.usuarioSubject.asObservable();

  constructor(private readonly http: HttpClient) {}

  get usuarioAtual(): UsuarioAutenticado | null {
    return this.usuarioSubject.value;
  }

  get token(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  estaAutenticado(): boolean {
    return !!this.token;
  }

  cadastrar(payload: {
    nome: string;
    email: string;
    senha: string;
  }): Observable<UsuarioAutenticado> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/register`, payload).pipe(
      tap((resposta) => this.salvarSessao(resposta)),
      map((resposta) => resposta.user)
    );
  }

  login(payload: { email: string; senha: string }): Observable<UsuarioAutenticado> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, payload).pipe(
      tap((resposta) => this.salvarSessao(resposta)),
      map((resposta) => resposta.user)
    );
  }

  carregarUsuarioAtual(): Observable<UsuarioAutenticado | null> {
    if (!this.token) {
      this.usuarioSubject.next(null);
      return of(null);
    }

    return this.http.get<{ user: UsuarioAutenticado }>(`${this.apiUrl}/auth/me`).pipe(
      map((resposta) => resposta.user),
      tap((user) => this.usuarioSubject.next(user)),
      catchError(() => {
        this.logout();
        return of(null);
      })
    );
  }

  logout(): void {
    localStorage.removeItem(this.tokenKey);
    this.usuarioSubject.next(null);
  }

  atualizarParaPro(): Observable<UsuarioAutenticado> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/upgrade-pro`, {}).pipe(
      tap((resposta) => this.salvarSessao(resposta)),
      map((resposta) => resposta.user)
    );
  }

  private salvarSessao(resposta: AuthResponse): void {
    localStorage.setItem(this.tokenKey, resposta.token);
    this.usuarioSubject.next(resposta.user);
  }
}
