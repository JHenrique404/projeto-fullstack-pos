import { Component } from '@angular/core';

interface Produto {
  nome: string;
  categoria: string;
  valor: number;
}

@Component({
  selector: 'app-lista-produto',
  templateUrl: './lista-produto.component.html',
  styleUrls: ['./lista-produto.component.css']
})
export class ListaProdutoComponent {
  produtos: Produto[] = [
    { nome: 'Produto 1', categoria: 'Categoria X', valor: 100 },
    { nome: 'Produto 2', categoria: 'Categoria Y', valor: 250 },
    { nome: 'Produto 3', categoria: 'Categoria Z', valor: 399.9 }
  ];
}
