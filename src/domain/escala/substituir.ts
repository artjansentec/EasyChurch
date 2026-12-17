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
  /** A vaga com o novo titular e o novo backup. */
  atualizada: Escalacao;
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
  const { escalacao, doDia, contexto } = entrada;
  const saiu = escalacao.pessoaId;
  if (saiu === null) throw new Error("Vaga sem titular: não há falta para registrar.");

  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(contexto, opcoes);
  const historico = new HistoricoCarga(entrada.historico);
  const sorteio = criarSorteio(opcoes.semente);
  const { data, funcaoId, vaga } = escalacao;
  const alertas: Alerta[] = [];

  const mesmaVaga = (e: Escalacao) => e.funcaoId === funcaoId && e.vaga === vaga;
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
    if (mesmaVaga(e) || e.backupPessoaId !== saiu || e.pessoaId === null) continue;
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
    if (b === null) alertas.push({ data, funcaoId: e.funcaoId, vaga: e.vaga, tipo: "sem_backup" });
  }

  return {
    atualizada: {
      ...escalacao,
      pessoaId: entrou,
      backupPessoaId: novoBackup,
      origem: "substituicao",
      travada: true,
    },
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
}

/** Quem pode assumir a vaga, melhor primeiro. O backup previsto vem à parte. */
export function opcoesDeTroca(entrada: Omit<EntradaSubstituicao, "escolhidoId">): {
  previsto: OpcaoDeTroca | null;
  outras: OpcaoDeTroca[];
} {
  const { escalacao, doDia, contexto } = entrada;
  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(contexto, opcoes);
  const historico = new HistoricoCarga(entrada.historico);
  const funcoesNoDia = new Map<number, number[]>();
  for (const e of doDia) {
    if ((e.funcaoId === escalacao.funcaoId && e.vaga === escalacao.vaga) || e.pessoaId === null) continue;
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
