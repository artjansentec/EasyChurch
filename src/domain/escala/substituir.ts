import type { Alerta, Contexto, Escalacao, Opcoes } from "../tipos";
import { OPCOES_PADRAO } from "../tipos";
import { criarSorteio, Regras } from "./candidatos";
import { HistoricoCarga, type Atribuicao } from "./carga";
import { escolherBackup } from "./gerar";

export interface EntradaSubstituicao {
  /** A vaga em que houve a falta. */
  escalacao: Escalacao;
  /** Todas as escalações do mesmo domingo (inclusive a da falta). */
  doDia: Escalacao[];
  /** Contexto já com a indisponibilidade de quem faltou. */
  contexto: Contexto;
  historico: Atribuicao[];
  /** Pessoa escolhida pelo coordenador. Sem ela, o backup previsto assume. */
  escolhidoId?: number;
  opcoes?: Partial<Opcoes>;
}

export interface ResultadoSubstituicao {
  /** A vaga com o novo titular e o novo backup (na função principal do grupo, se houver). */
  atualizada: Escalacao;
  /** Vagas das funções que andam junto com ela (Oferta da Ceia), com a mesma pessoa. */
  juntas: Escalacao[];
  /** Outras vagas do dia em que quem faltou era o backup (backup recalculado). */
  outras: Escalacao[];
  saiu: number;
  entrou: number | null;
  /** true quando quem entrou era o backup previsto. */
  eraBackupPrevisto: boolean;
  alertas: Alerta[];
}

/** Seção 4 do REGRAS.md. Não recebe nem devolve o motivo da falta, por construção. */
export function substituir(entrada: EntradaSubstituicao): ResultadoSubstituicao {
  const { doDia, contexto } = entrada;
  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(contexto, opcoes);
  const escalacao = naPrincipal(regras, entrada.escalacao, doDia);
  const saiu = escalacao.pessoaId;
  if (saiu === null) throw new Error("Vaga sem titular: não há falta para registrar.");

  const historico = new HistoricoCarga(entrada.historico, new Set(regras.seguidoras.keys()));
  const sorteio = criarSorteio(opcoes.semente);
  const { data, funcaoId, vaga } = escalacao;
  const alertas: Alerta[] = [];

  const mesmaVaga = (e: Escalacao) =>
    regras.principal(e.funcaoId) === regras.principal(funcaoId) && e.vaga === vaga;
  const funcoesNoDia = new Map<number, number[]>();
  for (const e of doDia) {
    if (mesmaVaga(e) || e.pessoaId === null) continue;
    funcoesNoDia.set(e.pessoaId, [...(funcoesNoDia.get(e.pessoaId) ?? []), e.funcaoId]);
  }

  const previsto = escalacao.backupPessoaId;
  const previstoServe =
    previsto !== null &&
    previsto !== saiu &&
    regras.disponivel(previsto, data) &&
    regras.nivel(previsto, funcaoId) !== "nunca" &&
    regras.frequenciaParaAcumular(funcoesNoDia.get(previsto) ?? [], funcaoId) !== null;

  const escolhido = entrada.escolhidoId;
  if (escolhido !== undefined && escolhido === saiu) throw new Error("Escolha outra pessoa.");
  const entrou =
    escolhido !== undefined
      ? escolhido
      : previstoServe
        ? previsto
        : escolherBackup(regras, { data, funcaoId, titular: saiu, funcoesNoDia, historico, sorteio });

  if (entrou === null) alertas.push({ data, funcaoId, vaga, tipo: "vaga_vazia" });
  else funcoesNoDia.set(entrou, [...(funcoesNoDia.get(entrou) ?? []), funcaoId]);

  const novoBackup =
    entrou === null
      ? null
      : escolherBackup(regras, {
          data,
          funcaoId,
          titular: entrou,
          funcoesNoDia,
          historico,
          sorteio,
          excluir: [saiu],
        });
  if (entrou !== null && novoBackup === null) alertas.push({ data, funcaoId, vaga, tipo: "sem_backup" });

  const outras: Escalacao[] = [];
  for (const e of doDia) {
    if (mesmaVaga(e) || regras.seguidoras.has(e.funcaoId)) continue;
    if (e.backupPessoaId !== saiu || e.pessoaId === null) continue;
    const b = escolherBackup(regras, {
      data,
      funcaoId: e.funcaoId,
      titular: e.pessoaId,
      funcoesNoDia,
      historico,
      sorteio,
      excluir: [saiu],
    });
    outras.push({ ...e, backupPessoaId: b });
    outras.push(...seguidorasDe(regras, e, doDia).map((x) => ({ ...x, backupPessoaId: b })));
    if (b === null) alertas.push({ data, funcaoId: e.funcaoId, vaga: e.vaga, tipo: "sem_backup" });
  }

  const novo = { pessoaId: entrou, backupPessoaId: novoBackup, origem: "substituicao" as const, travada: true };
  return {
    atualizada: { ...escalacao, ...novo },
    juntas: seguidorasDe(regras, escalacao, doDia).map((x) => ({ ...x, ...novo })),
    outras,
    saiu,
    entrou,
    eraBackupPrevisto: entrou !== null && entrou === previsto,
    alertas,
  };
}

export interface OpcaoDeTroca {
  pessoaId: number;
  nivel: "gosta" | "pode";
  /** Vezes na função dentro da janela de carga. */
  vezesNaFuncao: number;
  /** true se já tem outra função no dia (usaria uma combinação). */
  acumula: boolean;
  /** true se já é o backup de outra vaga no dia (só na escolha de backup). */
  jaEBackup?: boolean;
}

/** Quem pode assumir a vaga, melhor primeiro. O backup previsto vem à parte. */
export function opcoesDeTroca(entrada: Omit<EntradaSubstituicao, "escolhidoId">): {
  previsto: OpcaoDeTroca | null;
  outras: OpcaoDeTroca[];
} {
  const { doDia, contexto } = entrada;
  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(contexto, opcoes);
  const escalacao = naPrincipal(regras, entrada.escalacao, doDia);
  const historico = new HistoricoCarga(entrada.historico, new Set(regras.seguidoras.keys()));
  const funcoesNoDia = new Map<number, number[]>();
  for (const e of doDia) {
    const mesma =
      regras.principal(e.funcaoId) === regras.principal(escalacao.funcaoId) && e.vaga === escalacao.vaga;
    if (mesma || e.pessoaId === null) continue;
    funcoesNoDia.set(e.pessoaId, [...(funcoesNoDia.get(e.pessoaId) ?? []), e.funcaoId]);
  }
  const excluir = new Set(escalacao.pessoaId !== null ? [escalacao.pessoaId] : []);
  const { livres, combinaveis } = regras.classificar({
    data: escalacao.data,
    funcaoId: escalacao.funcaoId,
    funcoesNoDia,
    excluir,
    historico,
    sorteio: criarSorteio(opcoes.semente),
  });
  const todas = [...livres, ...combinaveis].map((c) => ({
    pessoaId: c.pessoaId,
    nivel: c.nivel,
    vezesNaFuncao: c.carga.naFuncao,
    acumula: c.frequencia !== null,
  }));
  const previsto = todas.find((o) => o.pessoaId === escalacao.backupPessoaId) ?? null;
  return { previsto, outras: todas.filter((o) => o !== previsto) };
}

/** Quem pode ser o backup da vaga, melhor primeiro. Não inclui o titular nem o backup atual. */
export function opcoesDeBackup(entrada: Omit<EntradaSubstituicao, "escolhidoId">): OpcaoDeTroca[] {
  const { doDia, contexto } = entrada;
  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(contexto, opcoes);
  const escalacao = naPrincipal(regras, entrada.escalacao, doDia);
  if (escalacao.pessoaId === null) return [];
  const funcoesNoDia = new Map<number, number[]>();
  const backupsNoDia = new Map<number, number>();
  for (const e of doDia) {
    if (regras.seguidoras.has(e.funcaoId)) continue; // a Oferta conta junto com a Ceia
    if (e.funcaoId === escalacao.funcaoId && e.vaga === escalacao.vaga) continue;
    if (e.pessoaId !== null) funcoesNoDia.set(e.pessoaId, [...(funcoesNoDia.get(e.pessoaId) ?? []), e.funcaoId]);
    if (e.backupPessoaId !== null) backupsNoDia.set(e.backupPessoaId, (backupsNoDia.get(e.backupPessoaId) ?? 0) + 1);
  }
  const { livres, combinaveis } = regras.classificar({
    data: escalacao.data,
    funcaoId: escalacao.funcaoId,
    funcoesNoDia,
    excluir: new Set([escalacao.pessoaId, ...(escalacao.backupPessoaId !== null ? [escalacao.backupPessoaId] : [])]),
    historico: new HistoricoCarga(entrada.historico, new Set(regras.seguidoras.keys())),
    sorteio: criarSorteio(opcoes.semente),
    backupsNoDia,
  });
  return [...livres, ...combinaveis].map((c) => ({
    pessoaId: c.pessoaId,
    nivel: c.nivel,
    vezesNaFuncao: c.carga.naFuncao,
    acumula: c.frequencia !== null,
    jaEBackup: c.backupsNoDia > 0,
  }));
}

/** Falta na Oferta é falta na Ceia: a troca é sempre feita pela função principal. */
export function naPrincipal(regras: Regras, escalacao: Escalacao, doDia: Escalacao[]): Escalacao {
  const principal = regras.principal(escalacao.funcaoId);
  if (principal === escalacao.funcaoId) return escalacao;
  return doDia.find((e) => e.funcaoId === principal && e.vaga === escalacao.vaga) ?? escalacao;
}

/** Vagas do mesmo dia que seguem esta (a Oferta da Ceia). */
export function seguidorasDe(regras: Regras, escalacao: Escalacao, doDia: Escalacao[]): Escalacao[] {
  return doDia.filter(
    (e) =>
      e.funcaoId !== escalacao.funcaoId &&
      regras.seguidoras.get(e.funcaoId) === escalacao.funcaoId &&
      e.vaga === escalacao.vaga,
  );
}

/** Alguém fora das sugestões da regra, que o coordenador pode escolher mesmo assim. */
export interface OutraPessoa {
  pessoaId: number;
  /** null: "Nunca" nesta função (marcou Nunca ou não marcou nada, que vale Nunca). */
  nivel: "gosta" | "pode" | null;
  vezesNaFuncao: number;
  /** Funções que a pessoa já tem no domingo (sem combinação permitida com esta). */
  jaFazNoDia: number[];
}

/**
 * Todo mundo ativo e disponível no dia que não está nas sugestões da regra: quem está como "Nunca"
 * na função e quem já tem outra função no dia sem combinação permitida. É o coordenador que decide,
 * vendo o aviso. Ficam de fora quem está indisponível, os visitantes e quem está em `excluir`.
 */
export function outrasPessoas(
  entrada: Omit<EntradaSubstituicao, "escolhidoId">,
  args: { sugeridas: number[]; excluir: (number | null)[] },
): OutraPessoa[] {
  const { doDia, contexto } = entrada;
  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(contexto, opcoes);
  const escalacao = naPrincipal(regras, entrada.escalacao, doDia);
  const historico = new HistoricoCarga(entrada.historico, new Set(regras.seguidoras.keys()));
  const fora = new Set([...args.sugeridas, ...args.excluir.filter((x): x is number => x !== null)]);
  const funcoesNoDia = new Map<number, number[]>();
  for (const e of doDia) {
    if (e.pessoaId === null || regras.seguidoras.has(e.funcaoId)) continue;
    if (regras.principal(e.funcaoId) === regras.principal(escalacao.funcaoId) && e.vaga === escalacao.vaga) continue;
    funcoesNoDia.set(e.pessoaId, [...(funcoesNoDia.get(e.pessoaId) ?? []), e.funcaoId]);
  }
  const lista: OutraPessoa[] = [];
  for (const p of contexto.pessoas) {
    if (!p.ativo || p.visitante || fora.has(p.id)) continue;
    if (!regras.disponivel(p.id, escalacao.data)) continue;
    const nivel = regras.nivel(p.id, escalacao.funcaoId);
    lista.push({
      pessoaId: p.id,
      nivel: nivel === "nunca" ? null : nivel,
      vezesNaFuncao: historico.carga(p.id, escalacao.funcaoId, escalacao.data, opcoes.janelaSemanas).naFuncao,
      jaFazNoDia: funcoesNoDia.get(p.id) ?? [],
    });
  }
  // Primeiro quem faz a função, depois quem está livre no dia, depois quem menos fez a função.
  return lista.sort(
    (a, b) =>
      Number(a.nivel === null) - Number(b.nivel === null) ||
      a.jaFazNoDia.length - b.jaFazNoDia.length ||
      a.vezesNaFuncao - b.vezesNaFuncao,
  );
}
