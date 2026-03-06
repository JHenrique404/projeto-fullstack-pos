import { Component, OnInit } from '@angular/core';
import {
  FinanceiroService,
  FiltroMovimentacao,
  Movimentacao,
} from '../services/financeiro.service';

interface FiltroTela {
  tipo: '' | 'entrada' | 'saida';
  categoria: string;
  dataInicio: string;
  dataFim: string;
}

@Component({
  selector: 'app-financeiro',
  templateUrl: './financeiro.component.html',
  styleUrls: ['./financeiro.component.css'],
})
export class FinanceiroComponent implements OnInit {
  movimentacoes: Movimentacao[] = [];
  paginaAtual = 1;
  readonly itensPorPagina = 10;
  carregando = false;
  erro = '';
  editandoId = '';
  movimentacaoEmEdicao: Movimentacao | null = null;
  resumoRefreshToken = 0;
  modalAberto = false;
  private filtroDebounceId: ReturnType<typeof setTimeout> | null = null;

  filtro: FiltroTela = {
    tipo: '',
    categoria: '',
    dataInicio: '',
    dataFim: '',
  };

  constructor(private readonly financeiroService: FinanceiroService) {}

  ngOnInit(): void {
    this.carregarDados();
  }

  abrirNovaMovimentacao(): void {
    this.cancelarEdicaoInterna();
    this.modalAberto = true;
  }

  fecharModal(): void {
    this.modalAberto = false;
    this.cancelarEdicaoInterna();
  }

  carregarDados(): void {
    this.carregando = true;
    this.erro = '';

    this.financeiroService.listar(this.filtroParaApi()).subscribe({
      next: (lista) => {
        this.movimentacoes = lista;
        this.paginaAtual = 1;
        this.carregando = false;
      },
      error: (err) => {
        this.erro = err?.error?.error ?? 'Erro ao carregar movimentacoes';
        this.carregando = false;
      },
    });
  }

  limparFiltro(): void {
    if (this.filtroDebounceId) clearTimeout(this.filtroDebounceId);
    this.filtro = { tipo: '', categoria: '', dataInicio: '', dataFim: '' };
    this.carregarDados();
  }

  onFiltroAlterado(): void {
    if (this.filtroDebounceId) clearTimeout(this.filtroDebounceId);
    this.carregarDados();
  }

  onCategoriaAlterada(): void {
    if (this.filtroDebounceId) clearTimeout(this.filtroDebounceId);
    this.filtroDebounceId = setTimeout(() => {
      this.carregarDados();
      this.filtroDebounceId = null;
    }, 350);
  }

  salvarMovimentacao(payload: Movimentacao): void {
    if (this.editandoId) {
      this.financeiroService.atualizar(this.editandoId, payload).subscribe({
        next: () => {
          this.fecharModal();
          this.carregarDados();
          this.atualizarResumo();
        },
        error: (err) => {
          this.erro = err?.error?.error ?? 'Erro ao atualizar movimentacao';
          if (this.deveFecharModalPorLimitePlano(this.erro)) this.fecharModal();
        },
      });
      return;
    }

    this.financeiroService.criar(payload).subscribe({
      next: () => {
        this.fecharModal();
        this.carregarDados();
        this.atualizarResumo();
      },
      error: (err) => {
        this.erro = err?.error?.error ?? 'Erro ao criar movimentacao';
        if (this.deveFecharModalPorLimitePlano(this.erro)) this.fecharModal();
      },
    });
  }

  editarMovimentacao(id: string): void {
    this.financeiroService.obterPorId(id).subscribe({
      next: (movimentacao) => {
        this.editandoId = id;
        this.movimentacaoEmEdicao = movimentacao;
        this.modalAberto = true;
      },
      error: (err) => {
        this.erro = err?.error?.error ?? 'Erro ao buscar movimentacao';
      },
    });
  }

  removerMovimentacao(id: string): void {
    const confirmou = window.confirm('Deseja remover esta movimentacao?');
    if (!confirmou) return;

    this.financeiroService.remover(id).subscribe({
      next: () => {
        if (this.editandoId === id) this.fecharModal();
        this.carregarDados();
        this.atualizarResumo();
      },
      error: (err) => {
        this.erro = err?.error?.error ?? 'Erro ao remover movimentacao';
      },
    });
  }

  cancelarEdicao(): void {
    this.fecharModal();
  }

  get movimentacoesPaginadas(): Movimentacao[] {
    const inicio = (this.paginaAtual - 1) * this.itensPorPagina;
    const fim = inicio + this.itensPorPagina;
    return this.movimentacoes.slice(inicio, fim);
  }

  get totalPaginas(): number {
    return Math.max(
      1,
      Math.ceil(this.movimentacoes.length / this.itensPorPagina),
    );
  }

  get inicioItemAtual(): number {
    if (this.movimentacoes.length === 0) return 0;
    return (this.paginaAtual - 1) * this.itensPorPagina + 1;
  }

  get fimItemAtual(): number {
    return Math.min(
      this.paginaAtual * this.itensPorPagina,
      this.movimentacoes.length,
    );
  }

  get mostrarPaginacao(): boolean {
    return this.movimentacoes.length > this.itensPorPagina;
  }

  irParaPagina(pagina: number): void {
    if (pagina < 1 || pagina > this.totalPaginas) return;
    this.paginaAtual = pagina;
  }

  paginaAnterior(): void {
    this.irParaPagina(this.paginaAtual - 1);
  }

  proximaPagina(): void {
    this.irParaPagina(this.paginaAtual + 1);
  }

  private filtroParaApi(): FiltroMovimentacao {
    return {
      tipo: this.filtro.tipo || undefined,
      categoria: this.filtro.categoria || undefined,
      dataInicio: this.filtro.dataInicio || undefined,
      dataFim: this.filtro.dataFim || undefined,
    };
  }

  private atualizarResumo(): void {
    this.resumoRefreshToken += 1;
  }

  private cancelarEdicaoInterna(): void {
    this.editandoId = '';
    this.movimentacaoEmEdicao = null;
  }

  private deveFecharModalPorLimitePlano(mensagemErro: string): boolean {
    const normalizada = mensagemErro
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return normalizada.includes('plano normal permite no maximo 2 movimentacoes do tipo');
  }
}
