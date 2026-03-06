import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { Movimentacao } from '../services/financeiro.service';

@Component({
  selector: 'app-financeiro-form',
  templateUrl: './financeiro-form.component.html',
  styleUrls: ['./financeiro-form.component.css']
})
export class FinanceiroFormComponent implements OnChanges {
  @Input() movimentacao: Movimentacao | null = null;
  @Input() editando = false;

  @Output() salvar = new EventEmitter<Movimentacao>();
  @Output() cancelar = new EventEmitter<void>();

  model: Movimentacao = this.criarModelVazio();

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.movimentacao) {
      this.model = this.movimentacao
        ? { ...this.movimentacao, data: this.formatarDataInput(this.movimentacao.data) }
        : this.criarModelVazio();
    }
  }

  submit(): void {
    this.salvar.emit({ ...this.model });
    if (!this.editando) {
      this.model = this.criarModelVazio();
    }
  }

  cancelarEdicao(): void {
    this.cancelar.emit();
    this.model = this.criarModelVazio();
  }

  private criarModelVazio(): Movimentacao {
    return {
      tipo: 'entrada',
      categoria: '',
      valor: 0,
      data: new Date().toISOString().slice(0, 10),
      descricao: ''
    };
  }

  private formatarDataInput(data: string): string {
    return data ? new Date(data).toISOString().slice(0, 10) : this.criarModelVazio().data;
  }
}
