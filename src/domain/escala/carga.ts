import { somarDias } from "../datas";
import type { DataISO } from "../tipos";

/** Uma vez em que a pessoa serviu (titular) numa função. */
export interface Atribuicao {
  data: DataISO;
  funcaoId: number;
  pessoaId: number;
}

export interface Carga {
  total: number;
  naFuncao: number;
  /** Última data em que fez a função, ou null se nunca fez. */
  ultimaNaFuncao: DataISO | null;
}

/**
 * Registro de quem fez o quê. Vai crescendo durante a geração,
 * para que cada domingo enxergue a carga dos domingos anteriores.
 */
export class HistoricoCarga {
  private itens: Atribuicao[] = [];

  /** `ignorar`: funções que não contam carga (as que seguem outra, como a Oferta). */
  constructor(iniciais: Atribuicao[] = [], private ignorar: ReadonlySet<number> = new Set()) {
    for (const a of iniciais) this.registrar(a);
  }

  registrar(a: Atribuicao) {
    if (!this.ignorar.has(a.funcaoId)) this.itens.push(a);
  }

  /** Carga nas `janelaSemanas` semanas antes de `data` (sem contar o próprio dia). */
  carga(pessoaId: number, funcaoId: number, data: DataISO, janelaSemanas: number): Carga {
    const desde = somarDias(data, -7 * janelaSemanas);
    let total = 0;
    let naFuncao = 0;
    let ultimaNaFuncao: DataISO | null = null;
    for (const a of this.itens) {
      if (a.pessoaId !== pessoaId || a.data >= data) continue;
      if (a.funcaoId === funcaoId && (ultimaNaFuncao === null || a.data > ultimaNaFuncao)) {
        ultimaNaFuncao = a.data;
      }
      if (a.data < desde) continue;
      total++;
      if (a.funcaoId === funcaoId) naFuncao++;
    }
    return { total, naFuncao, ultimaNaFuncao };
  }
}
