import type { Alerta, Contexto, DataISO, Escalacao, Opcoes } from "../tipos";
import { OPCOES_PADRAO } from "../tipos";
import { criarSorteio, Regras } from "./candidatos";
import { HistoricoCarga, type Atribuicao } from "./carga";

export interface EntradaGeracao {
  /** Domingos com culto a preencher, em qualquer ordem. */
  datas: DataISO[];
  contexto: Contexto;
  /** Escalações já gravadas nessas datas. Só as travadas são mantidas. */
  existentes: Escalacao[];
  /** Quem serviu antes da primeira data (pelo menos a janela de carga). */
  historico: Atribuicao[];
  opcoes?: Partial<Opcoes>;
}

export interface ResultadoGeracao {
  escalacoes: Escalacao[];
  alertas: Alerta[];
}

/** Algoritmo da seção 3 do REGRAS.md (detalhado na seção 5 da ARQUITETURA.md). */
export function gerarEscala(entrada: EntradaGeracao): ResultadoGeracao {
  const opcoes = { ...OPCOES_PADRAO, ...entrada.opcoes };
  const regras = new Regras(entrada.contexto, opcoes);
  const historico = new HistoricoCarga(entrada.historico);
  const sorteio = criarSorteio(opcoes.semente);
  const funcoes = [...entrada.contexto.funcoes].sort((a, b) => a.ordem - b.ordem);

  const escalacoes: Escalacao[] = [];
  const alertas: Alerta[] = [];

  for (const data of [...entrada.datas].sort()) {
    const doDia: Escalacao[] = [];
    const funcoesNoDia = new Map<number, number[]>();
    const ocupar = (pessoaId: number, funcaoId: number) => {
      funcoesNoDia.set(pessoaId, [...(funcoesNoDia.get(pessoaId) ?? []), funcaoId]);
      historico.registrar({ data, funcaoId, pessoaId });
    };

    // 1. Vagas travadas (edição manual ou substituição) ficam como estão.
    const travadas = entrada.existentes.filter((e) => e.data === data && e.travada);
    for (const t of travadas) {
      doDia.push({ ...t });
      if (t.pessoaId !== null) ocupar(t.pessoaId, t.funcaoId);
    }

    // 2. Vagas livres, da função com menos candidatos para a com mais.
    const vagas: { funcaoId: number; vaga: number; ordem: number; elegiveis: number }[] = [];
    for (const f of funcoes) {
      const elegiveis = regras.contarElegiveis(f.id, data);
      for (let vaga = 1; vaga <= f.qtdPorDomingo; vaga++) {
        if (travadas.some((t) => t.funcaoId === f.id && t.vaga === vaga)) continue;
        vagas.push({ funcaoId: f.id, vaga, ordem: f.ordem, elegiveis });
      }
    }
    vagas.sort((a, b) => a.elegiveis - b.elegiveis || a.ordem - b.ordem || a.vaga - b.vaga);

    for (const { funcaoId, vaga } of vagas) {
      const { livres, combinaveis } = regras.classificar({
        data,
        funcaoId,
        funcoesNoDia,
        excluir: new Set(),
        historico,
        sorteio,
      });
      const escolhido = livres[0] ?? combinaveis[0];
      if (!escolhido) {
        alertas.push({ data, funcaoId, vaga, tipo: "vaga_vazia" });
      } else if (escolhido.frequencia !== null) {
        alertas.push({ data, funcaoId, vaga, tipo: "combinacao_usada", detalhe: escolhido.frequencia });
      }
      if (escolhido) ocupar(escolhido.pessoaId, funcaoId);
      doDia.push({
        data,
        funcaoId,
        vaga,
        pessoaId: escolhido?.pessoaId ?? null,
        backupPessoaId: null,
        origem: "auto",
        travada: false,
      });
    }

    // 3. Backups, depois que o dia inteiro está montado.
    const backupsNoDia = new Map<number, number>();
    for (const e of doDia) {
      if (e.pessoaId === null || e.backupPessoaId !== null) continue;
      const backup = escolherBackup(regras, {
        data,
        funcaoId: e.funcaoId,
        titular: e.pessoaId,
        funcoesNoDia,
        historico,
        sorteio,
        backupsNoDia,
      });
      e.backupPessoaId = backup;
      if (backup === null) alertas.push({ data, funcaoId: e.funcaoId, vaga: e.vaga, tipo: "sem_backup" });
      else backupsNoDia.set(backup, (backupsNoDia.get(backup) ?? 0) + 1);
    }

    escalacoes.push(...doDia.sort((a, b) => a.funcaoId - b.funcaoId || a.vaga - b.vaga));
  }

  return { escalacoes, alertas };
}

/** Melhor pessoa livre no dia; se não houver, alguém que possa acumular. */
export function escolherBackup(
  regras: Regras,
  args: {
    data: DataISO;
    funcaoId: number;
    titular: number;
    funcoesNoDia: Map<number, number[]>;
    historico: HistoricoCarga;
    sorteio: () => number;
    backupsNoDia?: Map<number, number>;
    excluir?: number[];
  },
): number | null {
  const { livres, combinaveis } = regras.classificar({
    data: args.data,
    funcaoId: args.funcaoId,
    funcoesNoDia: args.funcoesNoDia,
    excluir: new Set([args.titular, ...(args.excluir ?? [])]),
    historico: args.historico,
    sorteio: args.sorteio,
    backupsNoDia: args.backupsNoDia,
  });
  return (livres[0] ?? combinaveis[0])?.pessoaId ?? null;
}
