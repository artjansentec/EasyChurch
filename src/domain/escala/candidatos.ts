import type { Contexto, DataISO, Frequencia, Nivel, Opcoes } from "../tipos";
import type { Carga, HistoricoCarga } from "./carga";
import { frequenciaParaAcumular, indexarCombinacoes, pesoFrequencia } from "./combinacoes";
import { mapaSeguidoras } from "./juntas";

export interface Candidato {
  pessoaId: number;
  nivel: Exclude<Nivel, "nunca">;
  /** null = pessoa livre no dia; senão, a combinação que ela acumularia. */
  frequencia: Frequencia | null;
  carga: Carga;
  sorteio: number;
  /** Quantas vezes já é backup no mesmo dia (só usado ao escolher backups). */
  backupsNoDia: number;
}

export interface Classificacao {
  /** Pessoas sem outra função no dia, melhor primeiro. */
  livres: Candidato[];
  /** Pessoas que acumulariam função (combinação permitida), melhor primeiro. */
  combinaveis: Candidato[];
}

/** Gerador pseudoaleatório com semente (mulberry32). */
export function criarSorteio(semente: number): () => number {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Índices do contexto prontos para consulta rápida. */
export class Regras {
  readonly opcoes: Opcoes;
  private prefs = new Map<string, Nivel>();
  private indisp = new Map<number, { inicio: DataISO; fim: DataISO }[]>();
  private combos: ReturnType<typeof indexarCombinacoes>;
  readonly ativos: number[];
  /** Função seguidora → principal (Oferta → Ceia). */
  readonly seguidoras: Map<number, number>;

  constructor(readonly ctx: Contexto, opcoes: Opcoes) {
    this.opcoes = opcoes;
    this.seguidoras = mapaSeguidoras(ctx.funcoes);
    for (const p of ctx.preferencias) this.prefs.set(`${p.pessoaId}-${p.funcaoId}`, p.nivel);
    for (const i of ctx.indisponibilidades) {
      const l = this.indisp.get(i.pessoaId) ?? [];
      l.push({ inicio: i.inicio, fim: i.fim });
      this.indisp.set(i.pessoaId, l);
    }
    this.combos = indexarCombinacoes(ctx.combinacoes);
    this.ativos = ctx.pessoas.filter((p) => p.ativo).map((p) => p.id);
  }

  /** Sem preferência cadastrada vale "nunca". */
  nivel(pessoaId: number, funcaoId: number): Nivel {
    return this.prefs.get(`${pessoaId}-${funcaoId}`) ?? "nunca";
  }

  disponivel(pessoaId: number, data: DataISO): boolean {
    return !(this.indisp.get(pessoaId) ?? []).some((i) => i.inicio <= data && data <= i.fim);
  }

  /** A função que manda no grupo (Oferta → Ceia; as outras → elas mesmas). */
  principal(funcaoId: number): number {
    return this.seguidoras.get(funcaoId) ?? funcaoId;
  }

  /** Funções juntas contam como uma só (Ceia + Oferta = uma função no dia). */
  frequenciaParaAcumular(funcoesNoDia: number[], nova: number): Frequencia | null {
    const noDia = [...new Set(funcoesNoDia.map((f) => this.principal(f)))];
    return frequenciaParaAcumular(this.combos, noDia, this.principal(nova), this.opcoes.maxFuncoesPorPessoa);
  }

  /** Quantas pessoas poderiam fazer a função no dia (para preencher as mais difíceis primeiro). */
  contarElegiveis(funcaoId: number, data: DataISO): number {
    return this.ativos.filter((p) => this.nivel(p, funcaoId) !== "nunca" && this.disponivel(p, data))
      .length;
  }

  classificar(args: {
    data: DataISO;
    funcaoId: number;
    funcoesNoDia: Map<number, number[]>;
    excluir: Set<number>;
    historico: HistoricoCarga;
    sorteio: () => number;
    backupsNoDia?: Map<number, number>;
  }): Classificacao {
    const { data, funcaoId, funcoesNoDia, excluir, historico, sorteio, backupsNoDia } = args;
    const livres: Candidato[] = [];
    const combinaveis: Candidato[] = [];

    for (const pessoaId of this.ativos) {
      if (excluir.has(pessoaId)) continue;
      const nivel = this.nivel(pessoaId, funcaoId);
      if (nivel === "nunca") continue;
      if (!this.disponivel(pessoaId, data)) continue;

      const doDia = funcoesNoDia.get(pessoaId) ?? [];
      const frequencia = doDia.length === 0 ? null : this.frequenciaParaAcumular(doDia, funcaoId);
      if (doDia.length > 0 && frequencia === null) continue;

      const c: Candidato = {
        pessoaId,
        nivel,
        frequencia,
        carga: historico.carga(pessoaId, funcaoId, data, this.opcoes.janelaSemanas),
        sorteio: sorteio(),
        backupsNoDia: backupsNoDia?.get(pessoaId) ?? 0,
      };
      (frequencia === null ? livres : combinaveis).push(c);
    }

    livres.sort(comparar);
    combinaveis.sort(
      (a, b) => pesoFrequencia(a.frequencia!) - pesoFrequencia(b.frequencia!) || comparar(a, b),
    );
    return { livres, combinaveis };
  }
}

/** Ordem da seção 3 do REGRAS.md. Menor = melhor. */
export function comparar(a: Candidato, b: Candidato): number {
  return (
    a.backupsNoDia - b.backupsNoDia ||
    (a.nivel === b.nivel ? 0 : a.nivel === "gosta" ? -1 : 1) ||
    a.carga.naFuncao - b.carga.naFuncao ||
    a.carga.total - b.carga.total ||
    compararUltima(a.carga.ultimaNaFuncao, b.carga.ultimaNaFuncao) ||
    a.sorteio - b.sorteio
  );
}

/** Quem nunca fez vem antes; depois quem fez há mais tempo. */
function compararUltima(a: DataISO | null, b: DataISO | null): number {
  if (a === b) return 0;
  if (a === null) return -1;
  if (b === null) return 1;
  return a < b ? -1 : 1;
}
