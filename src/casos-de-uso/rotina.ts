import "server-only";
import { gravarConfig, lerConfig } from "@/db/repos/config";
import { listarFuncoes } from "@/db/repos/contexto";
import { domingosComCulto } from "@/db/repos/escala";
import { listarEventos } from "@/db/repos/eventos";
import * as repo from "@/db/repos/rotina";
import { hojeBrasilia, paraData, somarDias } from "@/domain/datas";
import { type DomingoComVaga, type EnvioPlanejado, planejarLembretes } from "@/domain/lembretes/planejar";
import { textoAvisoSubstituto } from "@/domain/mensagem/escala";
import type { DataISO } from "@/domain/tipos";
import { apagarConvite, criarConvite } from "@/integracoes/google/agenda";
import { contaDaIgreja, tokenDaIgreja } from "@/integracoes/google/oauth";
import { enviadorEmail } from "@/integracoes/email";

// Rotina diária (cron) e sincronização da agenda. Tudo é idempotente:
// rodar duas vezes não duplica convite nem e-mail.

const DIAS_AGENDA = 120;
const MAX_OPERACOES_AGENDA = 60;
const MAX_EMAILS = 80;

const fmtData = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
const fmtHora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });
export const horaBR = (d: Date) => fmtHora.format(d).replace(":00", "h").replace(":", "h");

const chaveVaga = (x: { data: string; funcaoId: number; vaga: number }) => `${x.data}|${x.funcaoId}|${x.vaga}`;

export interface ResultadoAgenda {
  criados: number;
  removidos: number;
  pendentes: number;
  erros: string[];
}

/**
 * Deixa o Google Agenda igual à escala: cada vaga futura com pessoa (e e-mail) tem um convite;
 * quando a pessoa da vaga muda, o convite antigo é cancelado e o novo é enviado.
 */
export async function sincronizarAgenda(): Promise<ResultadoAgenda | null> {
  if (!(await contaDaIgreja())) return null;
  await tokenDaIgreja(); // falha uma vez só, com a mensagem certa, se o acesso estiver com problema
  const hoje = hojeBrasilia();
  const [escalados, convites] = await Promise.all([
    repo.escaladosComContato(hoje, somarDias(hoje, DIAS_AGENDA)),
    repo.convitesDesde(hoje),
  ]);
  const desejados = new Map(escalados.filter((e) => e.email && e.pessoaId).map((e) => [chaveVaga(e), e]));
  const existentes = new Map(convites.map((c) => [chaveVaga(c), c]));

  const mesmoConvidado = (c: (typeof convites)[number], e: (typeof escalados)[number] | undefined) =>
    e !== undefined && c.pessoaId === e.pessoaId && (c.email === null || c.email === e.email!.toLowerCase());
  const remover = convites.filter((c) => !mesmoConvidado(c, desejados.get(chaveVaga(c))));
  const criar = [...desejados.values()].filter((e) => {
    const c = existentes.get(chaveVaga(e));
    return !c || !mesmoConvidado(c, e);
  });

  const r: ResultadoAgenda = { criados: 0, removidos: 0, pendentes: 0, erros: [] };
  let orcamento = MAX_OPERACOES_AGENDA;
  let falhas = 0;
  const falhou = (e: unknown) => {
    const m = String((e as Error).message);
    if (!r.erros.includes(m)) r.erros.push(m);
    falhas++;
  };

  for (const c of remover) {
    if (orcamento-- <= 0 || falhas >= 3) break;
    try {
      await apagarConvite(c.googleEventId);
      await repo.apagarConviteRegistro(c.id);
      r.removidos++;
    } catch (e) {
      falhou(e);
    }
  }
  const aindaExistem = new Set((await repo.convitesDesde(hoje)).map(chaveVaga));
  for (const e of criar) {
    if (aindaExistem.has(chaveVaga(e))) continue; // o antigo ainda não saiu: fica para a próxima
    if (orcamento-- <= 0 || falhas >= 3) break;
    try {
      const googleEventId = await criarConvite({
        data: e.data,
        funcao: e.funcao,
        emoji: e.emoji,
        nome: e.nome || e.nomeCompleto,
        email: e.email!,
      });
      const ok = await repo.gravarConvite({ ...e, pessoaId: e.pessoaId!, email: e.email!.toLowerCase(), googleEventId });
      if (ok) r.criados++;
      else await apagarConvite(googleEventId); // outra execução gravou primeiro
    } catch (err) {
      falhou(err);
    }
  }
  r.pendentes = Math.max(0, remover.length + criar.length - r.criados - r.removidos);
  return r;
}

/** Domingos dos próximos 30 dias com vaga sem ninguém (ou escala não gerada). */
async function domingosComVaga(hoje: DataISO): Promise<DomingoComVaga[]> {
  const fim = somarDias(hoje, 30);
  const [datas, funcoes, escalados] = await Promise.all([
    domingosComCulto(somarDias(hoje, 1), fim),
    listarFuncoes(),
    repo.escaladosComContato(hoje, fim),
  ]);
  return datas.flatMap((data) => {
    const doDia = escalados.filter((e) => e.data === data);
    if (!doDia.length) return [{ data, faltando: [] }];
    const faltando = funcoes.flatMap((f) => {
      const n = doDia.filter((e) => e.funcaoId === f.id).length;
      if (n >= f.qtdPorDomingo) return [];
      return [f.qtdPorDomingo > 1 ? `${f.nome} (${n} de ${f.qtdPorDomingo})` : f.nome];
    });
    return faltando.length ? [{ data, faltando }] : [];
  });
}

/** O que a rotina mandaria hoje (sem enviar nada). Usado na tela Avisos e no cron. */
export async function planejarHoje(hoje = hojeBrasilia()): Promise<EnvioPlanejado[]> {
  const [escalados, eventos, pessoas, coordenadores, vagas] = await Promise.all([
    repo.escaladosComContato(hoje, somarDias(hoje, 75)),
    listarEventos(paraData(hoje), paraData(somarDias(hoje, 70))),
    repo.pessoasComEmail(),
    repo.coordenadoresDaEscala(),
    domingosComVaga(hoje),
  ]);
  return planejarLembretes({
    hoje,
    escalados: escalados.map((e) => ({ ...e, nome: e.nome || e.nomeCompleto })),
    eventos: eventos.map((e) => ({
      id: e.id,
      titulo: e.titulo,
      data: fmtData.format(e.inicio),
      hora: horaBR(e.inicio),
      local: e.local,
    })),
    pessoas: pessoas.flatMap((p) => (p.email ? [{ nome: p.nome, email: p.email }] : [])),
    coordenadores,
    vagas,
  });
}

export interface ResultadoEmails {
  enviados: number;
  jaEnviados: number;
  pendentes: number;
  erros: string[];
}

async function enviarLembretes(planejados: EnvioPlanejado[]): Promise<ResultadoEmails> {
  const feitos = await repo.enviosFeitos([...new Set(planejados.map((p) => p.tipo))]);
  const novos = planejados.filter((p) => !feitos.has(`${p.tipo}|${p.referencia}|${p.para}`));
  const r: ResultadoEmails = { enviados: 0, jaEnviados: planejados.length - novos.length, pendentes: 0, erros: [] };
  if (!novos.length) return r;
  let falhas = 0;
  const email = await enviadorEmail();
  for (const p of novos.slice(0, MAX_EMAILS)) {
    // Reserva antes de enviar: duas execuções ao mesmo tempo não mandam o mesmo e-mail.
    if (!(await repo.registrarEnvio(p.tipo, p.referencia, p.para))) continue;
    try {
      await email.enviar({ para: p.para, assunto: p.assunto, texto: p.texto });
      r.enviados++;
    } catch (e) {
      await repo.desfazerEnvio(p.tipo, p.referencia, p.para);
      const m = String((e as Error).message);
      if (!r.erros.includes(m)) r.erros.push(m);
      if (++falhas >= 3) break; // Gmail fora do ar: tenta de novo amanhã
    }
  }
  r.pendentes = Math.max(0, novos.length - r.enviados);
  return r;
}

export interface ResultadoRotina {
  quando: string;
  agenda: ResultadoAgenda | null;
  emails: ResultadoEmails | null;
  aviso?: string;
  erro?: string;
}

/** Rotina diária completa. Guarda o resumo em `config` para a tela de Configurações. */
export async function rodarRotina(): Promise<ResultadoRotina> {
  const r: ResultadoRotina = { quando: new Date().toISOString(), agenda: null, emails: null };
  try {
    if (await contaDaIgreja()) {
      r.agenda = await sincronizarAgenda();
      r.emails = await enviarLembretes(await planejarHoje());
    } else {
      r.aviso = "Conta Google da igreja não conectada: nada foi enviado.";
    }
  } catch (e) {
    r.erro = (e as Error).message;
  }
  await gravarConfig({ ultima_rotina: JSON.stringify(r) });
  return r;
}

export async function ultimaRotina(): Promise<ResultadoRotina | null> {
  const c = await lerConfig(["ultima_rotina"]);
  try {
    return c.ultima_rotina ? (JSON.parse(c.ultima_rotina) as ResultadoRotina) : null;
  } catch {
    return null;
  }
}

/** Depois de mexer na escala: atualiza a agenda sem atrasar a tela. Erros só vão para o log. */
export async function sincronizarEmSegundoPlano() {
  try {
    await sincronizarAgenda();
  } catch (e) {
    console.error("Agenda:", (e as Error).message);
  }
}

/** E-mail para quem assumiu a vaga. Nunca informa o motivo da falta. */
export async function avisarSubstituto(args: {
  escalacaoId: number;
  pessoa: { id: number; nome: string; email: string | null };
  funcao: string;
  data: DataISO;
  eraBackupPrevisto: boolean;
}) {
  const { escalacaoId, pessoa, funcao, data, eraBackupPrevisto } = args;
  if (!pessoa.email || !(await contaDaIgreja())) return;
  const para = pessoa.email.toLowerCase();
  const referencia = `${escalacaoId}:${pessoa.id}`;
  if (!(await repo.registrarEnvio("substituicao", referencia, para))) return;
  try {
    await (await enviadorEmail()).enviar({
      para,
      assunto: `Você está na escala de ${funcao}`,
      texto: textoAvisoSubstituto({ nome: pessoa.nome, funcao, data, eraBackupPrevisto }).replaceAll("*", ""),
    });
  } catch (e) {
    await repo.desfazerEnvio("substituicao", referencia, para);
    console.error("Aviso de substituição:", (e as Error).message);
  }
}
