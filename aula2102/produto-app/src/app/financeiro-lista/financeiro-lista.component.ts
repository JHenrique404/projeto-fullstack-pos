import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Movimentacao } from '../services/financeiro.service';

@Component({
  selector: 'app-financeiro-lista',
  templateUrl: './financeiro-lista.component.html',
  styleUrls: ['./financeiro-lista.component.css']
})
export class FinanceiroListaComponent {
  @Input() movimentacoes: Movimentacao[] = [];

  @Output() editar = new EventEmitter<string>();
  @Output() remover = new EventEmitter<string>();

  editarRegistro(id?: string): void {
    if (!id) return;
    this.editar.emit(id);
  }

  removerRegistro(id?: string): void {
    if (!id) return;
    this.remover.emit(id);
  }

  classeTipo(tipo: string | undefined): string {
    return tipo === 'entrada' ? 'badge entrada' : 'badge saida';
  }

  formatarMoeda(valor: number | undefined): string {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(valor ?? 0);
  }
}
