import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { FinanceiroService, Saldo } from '../services/financeiro.service';

@Component({
  selector: 'app-financeiro-saldo',
  templateUrl: './financeiro-saldo.component.html',
  styleUrls: ['./financeiro-saldo.component.css']
})
export class FinanceiroSaldoComponent implements OnChanges {
  @Input() dataInicio = '';
  @Input() dataFim = '';
  @Input() refreshToken = 0;

  saldo: Saldo | null = null;
  erro = '';
  carregando = false;

  constructor(private readonly financeiroService: FinanceiroService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.dataInicio || changes.dataFim || changes.refreshToken) {
      this.carregarSaldo();
    }
  }

  carregarSaldo(): void {
    this.erro = '';
    this.carregando = true;

    this.financeiroService.obterSaldo({
      dataInicio: this.dataInicio || undefined,
      dataFim: this.dataFim || undefined
    }).subscribe({
      next: (saldo) => {
        this.saldo = saldo;
        this.carregando = false;
      },
      error: (err) => {
        this.saldo = null;
        this.erro = err?.error?.error ?? 'Erro ao carregar saldo';
        this.carregando = false;
      }
    });
  }

  formatarMoeda(valor: number | undefined): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor ?? 0);
  }
}
