import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface Movimentacao {
  _id?: string;
  tipo: 'entrada' | 'saida';
  categoria: string;
  valor: number;
  data: string;
  descricao?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Saldo {
  totalEntradas: number;
  totalSaidas: number;
  saldo: number;
}

export interface FiltroMovimentacao {
  tipo?: 'entrada' | 'saida';
  categoria?: string;
  dataInicio?: string;
  dataFim?: string;
}

type ListaMovimentacoesResponse =
  | Movimentacao[]
  | {
      movimentacoes?: Movimentacao[];
      data?: Movimentacao[];
      items?: Movimentacao[];
      resultados?: Movimentacao[];
      [key: string]: unknown;
    };

@Injectable({
  providedIn: 'root'
})
export class FinanceiroService {
  private readonly apiUrl = environment.apiUrl;

  constructor(private readonly http: HttpClient) {}

  listar(filtro?: FiltroMovimentacao): Observable<Movimentacao[]> {
    let params = new HttpParams();

    if (filtro?.tipo) params = params.set('tipo', filtro.tipo);
    if (filtro?.categoria) params = params.set('categoria', filtro.categoria);
    if (filtro?.dataInicio) params = params.set('dataInicio', filtro.dataInicio);
    if (filtro?.dataFim) params = params.set('dataFim', filtro.dataFim);

    return this.http
      .get<ListaMovimentacoesResponse>(`${this.apiUrl}/movimentacoes`, { params })
      .pipe(map((resposta) => this.normalizarListaMovimentacoes(resposta)));
  }

  criar(payload: Movimentacao): Observable<Movimentacao> {
    return this.http.post<Movimentacao>(`${this.apiUrl}/movimentacoes`, payload);
  }

  atualizar(id: string, payload: Movimentacao): Observable<Movimentacao> {
    return this.http.put<Movimentacao>(`${this.apiUrl}/movimentacoes/${id}`, payload);
  }

  obterPorId(id: string): Observable<Movimentacao> {
    return this.http.get<Movimentacao>(`${this.apiUrl}/movimentacoes/${id}`);
  }

  remover(id: string): Observable<{ ok: boolean }> {
    return this.http.delete<{ ok: boolean }>(`${this.apiUrl}/movimentacoes/${id}`);
  }

  obterSaldo(filtro?: Pick<FiltroMovimentacao, 'dataInicio' | 'dataFim'>): Observable<Saldo> {
    let params = new HttpParams();

    if (filtro?.dataInicio) params = params.set('dataInicio', filtro.dataInicio);
    if (filtro?.dataFim) params = params.set('dataFim', filtro.dataFim);

    return this.http.get<Saldo>(`${this.apiUrl}/saldo`, { params });
  }

  private normalizarListaMovimentacoes(resposta: ListaMovimentacoesResponse): Movimentacao[] {
    if (Array.isArray(resposta)) return resposta;

    const candidatos = [
      resposta.movimentacoes,
      resposta.data,
      resposta.items,
      resposta.resultados
    ];
    const listaDireta = candidatos.find(Array.isArray);
    if (listaDireta) return listaDireta;

    const valores = Object.values(resposta);
    const listaPorValores = valores.filter(this.ehMovimentacao);
    return listaPorValores.length > 0 ? (listaPorValores as Movimentacao[]) : [];
  }

  private ehMovimentacao = (valor: unknown): valor is Movimentacao => {
    if (!valor || typeof valor !== 'object') return false;
    const mov = valor as Partial<Movimentacao>;
    return typeof mov.tipo === 'string' && typeof mov.categoria === 'string' && typeof mov.valor === 'number';
  };
}
