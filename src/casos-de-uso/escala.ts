import "server-only";
import { eventoDaEscala, linkGoogleAgenda } from "@/domain/agenda/ics";
import { carregarContexto, carregarHistorico, listarFuncoes } from "@/db/repos/contexto";
import * as repo from "@/db/repos/escala";
import { obterVisitante } from "@/db/repos/pessoas";
import {
  domingosEntre,
  hojeBrasilia,
  primeiroDiaDoMes,
  proximoDomingo,
  ultimoDiaDoMes,
} from "@/domain/datas";
import { Regras, criarSorteio } from "@/domain/escala/candidatos";
import { HistoricoCarga } from "@/domain/escala/carga";
import { avaliarEdicao } from "@/domain/escala/editar";
import { escolherBackup, gerarEscala } from "@/domain/escala/gerar";
import { conflitosDeIndisponibilidade, indisponivelEm } from "@/domain/escala/conflitos";
import { calcularEquilibrio } from "@/domain/escala/equilibrio";
import { grupoDa, mapaSeguidoras } from "@/domain/escala/juntas";
import {
  naPrincipal,
  opcoesDeBackup,
  opcoesDeTroca,
  outrasPessoas,
  seguidorasDe,
  substituir,
  type OutraPessoa,
} from "@/domain/escala/substituir";
import { textoAvisoSubstituto, textoEscala, textoEscalaDoMes } from "@/domain/mensagem/escala";
import { OPCOES_PADRAO, type Alerta, type DataISO, type Escalacao } from "@/domain/tipos";

// Casos de uso da escala: buscam no banco, chamam o domínio e gravam.
// São chamados pelas Server Actions do painel, pelo bot e pelo cron.

export class ErroDeRegra extends Error {}

/**
 * Gera (ou refaz) a escala entre as datas. Nunca mexe no passado.
 * Vagas travadas (trocas e edições à mão) ficam, a não ser com `refazerTravadas`.
 */
export async function gerarPeriodo(
  inicio: DataISO,
  fim: DataISO,
  semente = Date.now(),
  refazerTravadas = false,
) {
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
    existentes: refazerTravadas ? [] : existentes,
    historico,
    opcoes: { semente },
  });
  await repo.salvarGeracao(datas, escalacoes, refazerTravadas);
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
  const nome = (id: number | null) => {
    const p = contexto.pessoas.find((x) => x.id === id);
    return p ? p.apelido || p.nome : null;
  };
  // Uma linha por função, com as vagas (Ajudantes têm duas).
  const linhas = contexto.funcoes.map((funcao) => ({
    funcao,
    vagas: escalacoes
      .filter((e) => e.funcaoId === funcao.id)
      .map((e) => ({
        id: e.id!,
        vaga: e.vaga,
        pessoa: nome(e.pessoaId),
        backup: nome(e.backupPessoaId),
        backupId: e.backupPessoaId,
        visitante: contexto.pessoas.some((p) => p.id === e.pessoaId && p.visitante),
        /** A pessoa marcou depois que não pode nesse dia: precisa trocar. */
        indisponivel: indisponivelEm(contexto.indisponibilidades, e.pessoaId, data),
        /** O mesmo para o backup: não dá para contar com ele. */
        backupIndisponivel: indisponivelEm(contexto.indisponibilidades, e.backupPessoaId, data),
        travada: e.travada,
        origem: e.origem,
      })),
  }));
  return {
    data,
    temCulto,
    escalacoes,
    linhas,
    gerada: escalacoes.length > 0,
    texto: temCulto && escalacoes.length > 0 ? textoEscala({ data, ...contexto, escalacoes }) : null,
  };
}

/** Escala de um mês ("2027-01"). Com `desde`, só os domingos a partir dessa data (o bot não manda os que já passaram). */
export async function escalaDoMes(mes: string, desde?: DataISO) {
  const primeiro = primeiroDiaDoMes(`${mes}-01`);
  const fim = ultimoDiaDoMes(primeiro);
  const inicio = desde && desde > primeiro ? desde : primeiro;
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
export async function registrarFalta(escalacaoId: number, coordenadorId: number, escolhidoId?: number) {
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

  if (escolhidoId !== undefined && !contexto.pessoas.some((p) => p.id === escolhidoId && p.ativo)) {
    throw new ErroDeRegra("Pessoa não encontrada.");
  }
  const r = substituir({ escalacao, doDia, contexto, historico, escolhidoId, opcoes: { semente: Date.now() } });
  await repo.salvarSubstituicao({ ...r, coordenadorId });

  const funcao = contexto.funcoes.find((f) => f.id === r.atualizada.funcaoId)!;
  const nomeFuncao = grupoDa(contexto.funcoes, funcao.id)?.nome ?? funcao.nome;
  const entrou = contexto.pessoas.find((p) => p.id === r.entrou);
  return {
    entrou: entrou ? { id: entrou.id, nome: entrou.apelido || entrou.nome } : null,
    alertas: r.alertas,
    /** Para o botão Desfazer: as vagas que mudaram, como eram e como ficaram. */
    desfazer: {
      escalacaoId: r.atualizada.id!,
      mudancas: [r.atualizada, ...r.juntas, ...r.outras].map((depois) => {
        const antes = doDia.find((e) => e.id === depois.id)!;
        return { antes: resumoDaVaga(antes), depois: { pessoaId: depois.pessoaId, backupPessoaId: depois.backupPessoaId } };
      }),
    },
    aviso: entrou
      ? textoAvisoSubstituto({
          nome: entrou.apelido || entrou.nome,
          funcao: nomeFuncao,
          data: escalacao.data,
          eraBackupPrevisto: r.eraBackupPrevisto,
          linkAgenda: linkGoogleAgenda(
            eventoDaEscala({ ...r.atualizada, slug: funcao.slug, funcao: nomeFuncao, emoji: funcao.emoji }),
          ),
        })
      : null,
  };
}

const resumoDaVaga = (e: Escalacao) => ({
  id: e.id!,
  pessoaId: e.pessoaId,
  backupPessoaId: e.backupPessoaId,
  origem: e.origem,
  travada: e.travada,
});

export type Desfazer = Awaited<ReturnType<typeof registrarFalta>>["desfazer"];

/** Desfaz a troca que acabou de ser feita. Se alguma vaga já mudou de novo, não mexe em nada. */
export async function desfazerFalta({ escalacaoId, mudancas }: Desfazer) {
  const vaga = await repo.buscarEscalacao(escalacaoId);
  if (!vaga) throw new ErroDeRegra("Vaga não encontrada.");
  if (vaga.data < hojeBrasilia()) throw new ErroDeRegra("Não dá para mudar um domingo que já passou.");
  const doDia = await repo.listarEscalacoes(vaga.data, vaga.data);
  const antes: Escalacao[] = [];
  for (const m of mudancas) {
    const atual = doDia.find((e) => e.id === m.antes.id);
    if (!atual || atual.pessoaId !== m.depois.pessoaId || atual.backupPessoaId !== m.depois.backupPessoaId) {
      throw new ErroDeRegra("A escala já mudou depois dessa troca. Ajuste pelo botão Trocar.");
    }
    antes.push({ ...atual, ...m.antes });
  }
  const saiu = antes.find((e) => e.id === escalacaoId)?.pessoaId;
  if (!saiu) throw new ErroDeRegra("Não achei a troca para desfazer.");
  await repo.desfazerSubstituicao({ antes, escalacaoId, saiu, data: vaga.data });
}

/** Dados da tela "Trocar pessoa": titular, backup previsto e outras opções. */
export async function dadosDaTroca(escalacaoId: number) {
  const escalacao = await repo.buscarEscalacao(escalacaoId);
  if (!escalacao) return null;
  const [contexto, doDia, historico] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(escalacao.data, escalacao.data),
    carregarHistorico(escalacao.data),
  ]);
  const o = opcoesDeTroca({ escalacao, doDia, contexto, historico });
  const nome = (id: number | null) => {
    const p = contexto.pessoas.find((x) => x.id === id);
    return p ? p.apelido || p.nome : null;
  };
  const comNome = <T extends { pessoaId: number }>(x: T) => ({ ...x, nome: nome(x.pessoaId)! });
  const entrada = { escalacao, doDia, contexto, historico };
  const paraBackup = opcoesDeBackup(entrada);
  const nomeDaFuncao = (id: number) => grupoDa(contexto.funcoes, id)?.nome ?? contexto.funcoes.find((f) => f.id === id)?.nome ?? "";
  /** "Nunca nesta função · já está em Abertura neste domingo" */
  const comAviso = (x: OutraPessoa) => ({
    pessoaId: x.pessoaId,
    nome: nome(x.pessoaId)!,
    vezesNaFuncao: x.vezesNaFuncao,
    aviso: [
      x.nivel === null ? "Nunca nesta função" : x.nivel === "gosta" ? "Gosta" : "Pode fazer",
      x.jaFazNoDia.length ? `já está em ${x.jaFazNoDia.map(nomeDaFuncao).join(" e ")} neste domingo` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  });
  const foraDaRegra = outrasPessoas(entrada, {
    sugeridas: [...(o.previsto ? [o.previsto] : []), ...o.outras].map((x) => x.pessoaId),
    excluir: [escalacao.pessoaId],
  }).map(comAviso);
  const previstoFora = o.previsto ? null : (foraDaRegra.find((x) => x.pessoaId === escalacao.backupPessoaId) ?? null);
  return {
    escalacao,
    funcao: contexto.funcoes.find((f) => f.id === escalacao.funcaoId)!,
    /** "Ceia e Oferta" quando a função anda junto com outra. */
    nomeFuncao: grupoDa(contexto.funcoes, escalacao.funcaoId)?.nome ?? null,
    titular: nome(escalacao.pessoaId),
    backup: nome(escalacao.backupPessoaId),
    passou: escalacao.data < hojeBrasilia(),
    janelaSemanas: OPCOES_PADRAO.janelaSemanas,
    previsto: o.previsto ? comNome(o.previsto) : null,
    outras: o.outras.map(comNome),
    /** Fora da regra (sem preferência ou já com função no dia): dá para escolher, com aviso. */
    outrasPessoas: foraDaRegra.filter((x) => x.pessoaId !== previstoFora?.pessoaId),
    /** O backup da escala quando ele não passa na regra (ex.: entrou em outra função no dia). */
    previstoFora,
    paraBackup: paraBackup.map(comNome),
    outrasParaBackup: outrasPessoas(entrada, {
      sugeridas: paraBackup.map((x) => x.pessoaId),
      excluir: [escalacao.pessoaId, escalacao.backupPessoaId],
    }).map(comAviso),
  };
}

/**
 * Troca só o backup: o titular continua. A vaga trava, para uma nova geração não desfazer a escolha.
 * Na Ceia e Oferta, vale para as duas.
 */
export async function trocarBackup(escalacaoId: number, pessoaId: number) {
  const escalacao = await repo.buscarEscalacao(escalacaoId);
  if (!escalacao) throw new ErroDeRegra("Vaga não encontrada.");
  if (escalacao.data < hojeBrasilia()) throw new ErroDeRegra("Não dá para mudar um domingo que já passou.");
  if (escalacao.pessoaId === null) throw new ErroDeRegra("Escale alguém nessa vaga antes de escolher o backup.");
  const [contexto, doDia, historico] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(escalacao.data, escalacao.data),
    carregarHistorico(escalacao.data),
  ]);
  const entrada = { escalacao, doDia, contexto, historico };
  const sugeridas = opcoesDeBackup(entrada).map((o) => o.pessoaId);
  const outras = outrasPessoas(entrada, { sugeridas, excluir: [escalacao.pessoaId, escalacao.backupPessoaId] });
  if (![...sugeridas, ...outras.map((o) => o.pessoaId)].includes(pessoaId)) {
    throw new ErroDeRegra("Essa pessoa não pode ser o backup dessa vaga. Atualize a página e escolha outra.");
  }
  const regras = new Regras(contexto, OPCOES_PADRAO);
  const principal = naPrincipal(regras, escalacao, doDia);
  for (const e of [principal, ...seguidorasDe(regras, principal, doDia)]) {
    await repo.atualizarEscalacao(e.id!, { backupPessoaId: pessoaId, travada: true });
  }
}

export type StatusDomingo = "sem_culto" | "nao_gerada" | "incompleta" | "proximo" | "completa";

/** Domingos do mês com o status de cada um (lista lateral da tela Escala e Agenda). */
export async function resumoDoMes(mes: string) {
  const inicio = primeiroDiaDoMes(`${mes}-01`);
  const fim = ultimoDiaDoMes(inicio);
  const [contexto, escalacoes, comCulto, marcados] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(inicio, fim),
    repo.domingosComCulto(inicio, fim),
    repo.listarDomingosMarcados(inicio, fim),
  ]);
  const funcoes = contexto.funcoes;
  const conflitos = conflitosDeIndisponibilidade(
    escalacoes,
    contexto.indisponibilidades,
    new Set(mapaSeguidoras(funcoes).keys()),
  );
  const vagasPorDomingo = funcoes.reduce((t, f) => t + f.qtdPorDomingo, 0);
  const proximo = proximoDomingo(hojeBrasilia());
  return domingosEntre(inicio, fim).map((data) => {
    const marcado = marcados.find((m) => m.data === data);
    const doDia = escalacoes.filter((e) => e.data === data);
    const preenchidas = doDia.filter((e) => e.pessoaId !== null).length;
    const faltam = vagasPorDomingo - preenchidas;
    let status: StatusDomingo;
    if (!comCulto.includes(data)) status = "sem_culto";
    else if (doDia.length === 0) status = "nao_gerada";
    else if (faltam > 0) status = "incompleta";
    else if (data === proximo) status = "proximo";
    else status = "completa";
    const indisponiveis = conflitos.filter((c) => c.data === data).length;
    return { data, status, faltam, indisponiveis, observacao: marcado?.observacao ?? null };
  });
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
  const regras = new Regras(contexto, OPCOES_PADRAO);
  // Ceia e Oferta mudam juntas: a edição vale para o grupo inteiro.
  const principal = naPrincipal(regras, escalacao, doDia);
  const grupo = [principal, ...seguidorasDe(regras, principal, doDia)];
  const alertas =
    pessoaId === null ? [] : avaliarEdicao({ escalacao, novaPessoaId: pessoaId, doDia, contexto });

  let backup = principal.backupPessoaId;
  if (pessoaId === null) backup = null;
  else if (backup === pessoaId || backup === null) {
    const funcoesNoDia = new Map<number, number[]>();
    for (const e of doDia) {
      if (grupo.some((g) => g.id === e.id) || e.pessoaId === null) continue;
      funcoesNoDia.set(e.pessoaId, [...(funcoesNoDia.get(e.pessoaId) ?? []), e.funcaoId]);
    }
    funcoesNoDia.set(pessoaId, [...(funcoesNoDia.get(pessoaId) ?? []), principal.funcaoId]);
    backup = escolherBackup(regras, {
      data: escalacao.data,
      funcaoId: principal.funcaoId,
      titular: pessoaId,
      funcoesNoDia,
      historico: new HistoricoCarga(historico, new Set(regras.seguidoras.keys())),
      sorteio: criarSorteio(Date.now()),
    });
  }

  for (const e of grupo) {
    await repo.atualizarEscalacao(e.id!, {
      pessoaId,
      backupPessoaId: backup,
      origem: "manual",
      travada: true,
    });
  }
  return { alertas };
}

/**
 * Põe um visitante (alguém de fora, só com o nome) em qualquer vaga.
 * A vaga trava e o backup continua o mesmo. Na Ceia e Oferta, entra nas duas.
 */
export async function escalarVisitante(escalacaoId: number, nome: string) {
  const escalacao = await repo.buscarEscalacao(escalacaoId);
  if (!escalacao) throw new ErroDeRegra("Vaga não encontrada.");
  if (escalacao.data < hojeBrasilia()) throw new ErroDeRegra("Não dá para mudar um domingo que já passou.");
  const [contexto, doDia] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(escalacao.data, escalacao.data),
  ]);
  const regras = new Regras(contexto, OPCOES_PADRAO);
  const principal = naPrincipal(regras, escalacao, doDia);
  const pessoaId = await obterVisitante(nome);
  for (const e of [principal, ...seguidorasDe(regras, principal, doDia)]) {
    await repo.atualizarEscalacao(e.id!, {
      pessoaId,
      backupPessoaId: principal.backupPessoaId === pessoaId ? null : principal.backupPessoaId,
      origem: "manual",
      travada: true,
    });
  }
  return { pessoaId };
}

export async function travarVaga(escalacaoId: number, travada: boolean) {
  const escalacao = await repo.buscarEscalacao(escalacaoId);
  if (!escalacao) throw new ErroDeRegra("Vaga não encontrada.");
  const [contexto, doDia] = await Promise.all([
    carregarContexto(),
    repo.listarEscalacoes(escalacao.data, escalacao.data),
  ]);
  const regras = new Regras(contexto, OPCOES_PADRAO);
  const principal = naPrincipal(regras, escalacao, doDia);
  for (const e of [principal, ...seguidorasDe(regras, principal, doDia)]) {
    await repo.atualizarEscalacao(e.id!, { travada });
  }
}

export async function definirCulto(data: DataISO, temCulto: boolean, observacao?: string | null) {
  await repo.definirCulto(data, temCulto, observacao);
}

export { listarFuncoes };

/**
 * Vagas futuras da pessoa num período (para avisar ao marcar uma data indisponível).
 * A Oferta vem junto com a Ceia: aparece uma vez só, como "Ceia e Oferta".
 */
export async function vagasDaPessoaNoPeriodo(pessoaId: number, inicio: DataISO, fim: DataISO) {
  const hoje = hojeBrasilia();
  const [funcoes, escalados] = await Promise.all([listarFuncoes(), repo.escaladosComFuncao(inicio, fim, pessoaId)]);
  const seguidoras = mapaSeguidoras(funcoes);
  return escalados
    .filter((e) => e.data >= hoje && !seguidoras.has(e.funcaoId))
    .map((e) => ({ escalacaoId: e.id, data: e.data, funcao: grupoDa(funcoes, e.funcaoId)?.nome ?? e.funcao }));
}

/** Quantas vezes cada pessoa serviu no período (relatório de equilíbrio). */
export async function equilibrioNoPeriodo(inicio: DataISO, fim: DataISO) {
  const [contexto, escalacoes] = await Promise.all([carregarContexto(), repo.listarEscalacoes(inicio, fim)]);
  return calcularEquilibrio(escalacoes, contexto.funcoes, contexto.pessoas, contexto.preferencias);
}
