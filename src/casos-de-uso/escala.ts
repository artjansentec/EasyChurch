import "server-only";
import { carregarContexto, carregarHistorico, listarFuncoes } from "@/db/repos/contexto";
import * as repo from "@/db/repos/escala";
import {
  hojeBrasilia,
  primeiroDiaDoMes,
  proximoDomingo,
  ultimoDiaDoMes,
} from "@/domain/datas";
import { Regras, criarSorteio } from "@/domain/escala/candidatos";
import { HistoricoCarga } from "@/domain/escala/carga";
import { avaliarEdicao } from "@/domain/escala/editar";
import { escolherBackup, gerarEscala } from "@/domain/escala/gerar";
import { substituir } from "@/domain/escala/substituir";
import { textoAvisoSubstituto, textoEscala, textoEscalaDoMes } from "@/domain/mensagem/escala";
import { OPCOES_PADRAO, type Alerta, type DataISO } from "@/domain/tipos";

// Casos de uso da escala: buscam no banco, chamam o domínio e gravam.
// São chamados pelas Server Actions do painel, pelo bot e pelo cron.

export class ErroDeRegra extends Error {}

/** Gera (ou refaz) a escala entre as datas. Nunca mexe no passado nem em vagas travadas. */
export async function gerarPeriodo(inicio: DataISO, fim: DataISO, semente = Date.now()) {
  const hoje = hojeBrasilia();
  const de = inicio < hoje ? hoje : inicio;
  if (de > fim) return { datas: [], alertas: [] as Alerta[] };

  const datas = await repo.domingosComCulto(de, fim);
  if (datas.length === 0) return { datas, alertas: [] as Alerta[] };

  const [contexto, existentes, historico] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(datas[0], datas[datas.length - 1]),
    carregarHistorico(datas[0]),
  ]);

  const { escalacoes, alertas } = gerarEscala({
    datas,
    contexto,
    existentes,
    historico,
    opcoes: { semente },
  });
  await repo.salvarGeracao(datas, escalacoes);
  return { datas, alertas };
}

/** Escala de um domingo + texto pronto para copiar. Padrão: o próximo domingo. */
export async function escalaDoDomingo(data: DataISO = proximoDomingo(hojeBrasilia())) {
  const [contexto, escalacoes, comCulto] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(data, data),
    repo.domingosComCulto(data, data),
  ]);
  const temCulto = comCulto.length > 0;
  return {
    data,
    temCulto,
    escalacoes,
    texto: temCulto ? textoEscala({ data, ...contexto, escalacoes }) : null,
  };
}

/** Escala de um mês ("2027-01"). */
export async function escalaDoMes(mes: string) {
  const inicio = primeiroDiaDoMes(`${mes}-01`);
  const fim = ultimoDiaDoMes(inicio);
  const [contexto, escalacoes, datas] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(inicio, fim),
    repo.domingosComCulto(inicio, fim),
  ]);
  return {
    inicio,
    fim,
    datas,
    escalacoes,
    funcoes: contexto.funcoes,
    texto: textoEscalaDoMes({ datas, ...contexto, escalacoes }),
  };
}

/** Falta: o backup assume, um novo backup é escolhido e o aviso volta pronto. */
export async function registrarFalta(escalacaoId: number, coordenadorId: number) {
  const escalacao = await repo.buscarEscalacao(escalacaoId);
  if (!escalacao) throw new ErroDeRegra("Vaga não encontrada.");
  if (escalacao.pessoaId === null) throw new ErroDeRegra("Essa vaga ainda não tem ninguém escalado.");
  if (escalacao.data < hojeBrasilia()) throw new ErroDeRegra("Não dá para mudar um domingo que já passou.");

  const [contexto, doDia, historico] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(escalacao.data, escalacao.data),
    carregarHistorico(escalacao.data),
  ]);
  contexto.indisponibilidades.push({
    pessoaId: escalacao.pessoaId,
    inicio: escalacao.data,
    fim: escalacao.data,
  });

  const r = substituir({ escalacao, doDia, contexto, historico, opcoes: { semente: Date.now() } });
  await repo.salvarSubstituicao({ ...r, coordenadorId });

  const funcao = contexto.funcoes.find((f) => f.id === escalacao.funcaoId)!;
  const entrou = contexto.pessoas.find((p) => p.id === r.entrou);
  return {
    entrou: entrou ? { id: entrou.id, nome: entrou.apelido || entrou.nome } : null,
    alertas: r.alertas,
    aviso: entrou
      ? textoAvisoSubstituto({
          nome: entrou.apelido || entrou.nome,
          funcao: funcao.nome,
          data: escalacao.data,
          eraBackupPrevisto: r.eraBackupPrevisto,
        })
      : null,
  };
}

/** Troca manual: sempre aceita, trava a vaga e devolve os avisos de regra. */
export async function editarVaga(escalacaoId: number, pessoaId: number | null) {
  const escalacao = await repo.buscarEscalacao(escalacaoId);
  if (!escalacao) throw new ErroDeRegra("Vaga não encontrada.");
  if (escalacao.data < hojeBrasilia()) throw new ErroDeRegra("Não dá para mudar um domingo que já passou.");

  const [contexto, doDia, historico] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(escalacao.data, escalacao.data),
    carregarHistorico(escalacao.data),
  ]);
  const alertas =
    pessoaId === null ? [] : avaliarEdicao({ escalacao, novaPessoaId: pessoaId, doDia, contexto });

  let backup = escalacao.backupPessoaId;
  if (pessoaId === null) backup = null;
  else if (backup === pessoaId || backup === null) {
    const funcoesNoDia = new Map<number, number[]>();
    for (const e of doDia) {
      if (e.id === escalacao.id || e.pessoaId === null) continue;
      funcoesNoDia.set(e.pessoaId, [...(funcoesNoDia.get(e.pessoaId) ?? []), e.funcaoId]);
    }
    funcoesNoDia.set(pessoaId, [...(funcoesNoDia.get(pessoaId) ?? []), escalacao.funcaoId]);
    backup = escolherBackup(new Regras(contexto, OPCOES_PADRAO), {
      data: escalacao.data,
      funcaoId: escalacao.funcaoId,
      titular: pessoaId,
      funcoesNoDia,
      historico: new HistoricoCarga(historico),
      sorteio: criarSorteio(Date.now()),
    });
  }

  await repo.atualizarEscalacao(escalacaoId, {
    pessoaId,
    backupPessoaId: backup,
    origem: "manual",
    travada: true,
  });
  return { alertas };
}

export async function travarVaga(escalacaoId: number, travada: boolean) {
  await repo.atualizarEscalacao(escalacaoId, { travada });
}

export async function definirCulto(data: DataISO, temCulto: boolean, observacao?: string | null) {
  await repo.definirCulto(data, temCulto, observacao);
}

export { listarFuncoes };
