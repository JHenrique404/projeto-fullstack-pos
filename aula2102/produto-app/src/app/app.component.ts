import { Component, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService, UsuarioAutenticado } from './auth/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit {
  usuarioLogado: UsuarioAutenticado | null = null;
  mostrarHeader = true;
  modalProAberto = false;
  carregandoUpgrade = false;
  erroUpgrade = '';
  celebracaoAtiva = false;
  particulasFogos: Array<{
    left: number;
    top: number;
    dx: number;
    dy: number;
    delay: number;
    cor: string;
    tamanho: number;
  }> = [];
  private timerCelebracao: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly authService: AuthService, private readonly router: Router) {}

  ngOnInit(): void {
    this.authService.usuario$.subscribe((user) => {
      this.usuarioLogado = user;
    });

    this.authService.carregarUsuarioAtual().subscribe();

    this.atualizarHeaderPorRota(this.router.url);
    this.router.events
      .pipe(filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd))
      .subscribe((evento) => this.atualizarHeaderPorRota(evento.urlAfterRedirects));
  }

  sair(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  abrirModalPro(): void {
    this.erroUpgrade = '';
    this.modalProAberto = true;
  }

  fecharModalPro(): void {
    if (this.carregandoUpgrade) return;
    this.modalProAberto = false;
    this.erroUpgrade = '';
  }

  ativarPro(): void {
    this.carregandoUpgrade = true;
    this.erroUpgrade = '';

    this.authService.atualizarParaPro().subscribe({
      next: () => {
        this.carregandoUpgrade = false;
        this.modalProAberto = false;
        this.dispararFogosExagerados();
      },
      error: (err) => {
        this.carregandoUpgrade = false;
        this.erroUpgrade = err?.error?.error ?? 'Erro ao atualizar para o plano PRO';
      }
    });
  }

  private dispararFogosExagerados(): void {
    if (this.timerCelebracao) clearTimeout(this.timerCelebracao);

    const cores = ['#00ff88', '#ffd166', '#4dabf7', '#ff6b6b', '#f783ff', '#ffffff', '#00e5ff', '#ffea00'];
    const total = 420;
    const particulas = [];

    for (let i = 0; i < total; i += 1) {
      particulas.push({
        left: Math.random() * 100,
        top: Math.random() * 62 + 6,
        dx: Math.random() * 520 - 260,
        dy: Math.random() * 520 - 260,
        delay: Math.random() * 1.8,
        cor: cores[Math.floor(Math.random() * cores.length)],
        tamanho: Math.random() * 11 + 4,
      });
    }

    this.particulasFogos = particulas;
    this.celebracaoAtiva = true;

    this.timerCelebracao = setTimeout(() => {
      this.celebracaoAtiva = false;
      this.particulasFogos = [];
      this.timerCelebracao = null;
    }, 2200);
  }

  private atualizarHeaderPorRota(url: string): void {
    this.mostrarHeader = !url.startsWith('/login');
  }
}
