import { IGREJA } from "@/config/igreja";
import { diaPorExtenso, diasEntre, formatarBR, mesPorExtenso, primeiroDiaDoMes, somarMeses } from "../datas";
import type { DataISO } from "../tipos";

// Decide QUAIS e-mails a rotina diária manda hoje (seção 5 do REGRAS.md, seção 8 da ARQUITETURA.md).
// Função pura: recebe a data de hoje e os dados, devolve a lista. Quem envia é o cron,
// que pula o que já está na tabela `envios` (tipo + referencia + destinatario).
// Como a regra usa "faltam até N dias" e não "faltam exatamente N dias", um dia sem rotina
// não faz ninguém perder o aviso: ele sai no dia seguinte.

export interface Escalado {
  data: DataISO;
  funcaoSlug: string;
  funcao: string;
  emoji: string;
  nome: string;
  email: string | null;
}

export interface EventoAviso {
  id: number;
  titulo: string;
  data: DataISO;
  hora: string;
  local: string | null;
}

export interface Contato {
  nome: string;
  email: string;
}

export interface DomingoComVaga {
  data: DataISO;
  /** Ex.: ["Leitura", "Ajudantes (1 de 2)"]. Vazio = a escala do dia ainda não foi gerada. */
  faltando: string[];
}

export type TipoEnvio = "resumo_mes" | "mensagem" | "evento" | "vaga_vazia";

export interface EnvioPlanejado {
  tipo: TipoEnvio;
  referencia: string;
  para: string;
  assunto: string;
  texto: string;
}

export const DIA_DO_RESUMO = 25;
export const AVISOS_MENSAGEM = [60, 30];
export const AVISOS_VAGA = [30, 14, 7, 3];

/** Menor limite que já foi alcançado (faltam ≤ limite), ou null se ainda está longe ou já passou. */
export function limiteAtual(faltam: number, limites: readonly number[]): number | null {
  if (faltam < 1) return null;
  const alcancados = limites.filter((l) => faltam <= l);
  return alcancados.length ? Math.min(...alcancados) : null;
}

const assinatura = ["", "Grato a todos!", `${IGREJA.nome} · enviado pelo EasyChurch`];

function linhaEvento(e: EventoAviso) {
  return `• ${formatarBR(e.data).slice(0, 5)} às ${e.hora}: ${e.titulo}${e.local ? ` (${e.local})` : ""}`;
}

export function planejarLembretes(args: {
  hoje: DataISO;
  escalados: Escalado[];
  eventos: EventoAviso[];
  pessoas: Contato[];
  coordenadores: Contato[];
  vagas: DomingoComVaga[];
}): EnvioPlanejado[] {
  const { hoje, escalados, eventos, pessoas, coordenadores, vagas } = args;
  const envios: EnvioPlanejado[] = [];
  const futuros = escalados.filter((e) => e.email && e.data > hoje);

  // 1. Resumo do mês seguinte, a partir do dia 25.
  if (Number(hoje.slice(8)) >= DIA_DO_RESUMO) {
    const mes = somarMeses(hoje.slice(0, 7), 1);
    const doMes = futuros.filter((e) => e.data.startsWith(mes));
    const eventosDoMes = eventos.filter((e) => e.data.startsWith(mes));
    const porEmail = Map.groupBy(doMes, (e) => e.email!.toLowerCase());
    const nomeDoMes = mesPorExtenso(primeiroDiaDoMes(`${mes}-01`));
    for (const [email, lista] of porEmail) {
      const ordenada = lista.toSorted((a, b) => a.data.localeCompare(b.data));
      envios.push({
        tipo: "resumo_mes",
        referencia: mes,
        para: email,
        assunto: `Sua escala de ${nomeDoMes}`,
        texto: [
          `Olá, ${ordenada[0].nome}! 👋`,
          "",
          `Estas são as suas datas na escala de ${nomeDoMes}:`,
          "",
          ...ordenada.map((e) => `• ${formatarBR(e.data).slice(0, 5)} (domingo): ${e.emoji} ${e.funcao}`),
          "",
          "Os convites também chegam no seu Google Agenda.",
          ...(eventosDoMes.length ? ["", "Eventos da igreja no mês:", ...eventosDoMes.map(linhaEvento)] : []),
          "",
          "Algum imprevisto? Avise o coordenador o quanto antes.",
          ...assinatura,
        ].join("\n"),
      });
    }
  }

  // 2. Quem traz a Mensagem: 60 e 30 dias antes.
  for (const e of futuros.filter((x) => x.funcaoSlug === "mensagem")) {
    const faltam = diasEntre(hoje, e.data);
    const limite = limiteAtual(faltam, AVISOS_MENSAGEM);
    if (limite === null) continue;
    envios.push({
      tipo: "mensagem",
      referencia: `${e.data}:${limite}`,
      para: e.email!.toLowerCase(),
      assunto: `Você traz a Mensagem em ${formatarBR(e.data)}`,
      texto: [
        `Olá, ${e.nome}! 👋`,
        "",
        `Lembrete com antecedência: você está escalado para trazer a ✝️ Mensagem no culto de ${diaPorExtenso(e.data)}, às ${IGREJA.horarioCulto}.`,
        `Faltam ${faltam} dias.`,
        "",
        "Se não puder, avise o coordenador o quanto antes para organizarmos a troca.",
        ...assinatura,
      ].join("\n"),
    });
  }

  // 3. Eventos: 30, 14, 7 e 1 dia antes, para todos com e-mail.
  for (const ev of eventos) {
    const faltam = diasEntre(hoje, ev.data);
    const limite = limiteAtual(faltam, IGREJA.lembretesEvento);
    if (limite === null) continue;
    const quando = faltam === 1 ? "é amanhã" : `é daqui a ${faltam} dias`;
    for (const p of pessoas) {
      envios.push({
        tipo: "evento",
        referencia: `${ev.id}:${limite}`,
        para: p.email.toLowerCase(),
        assunto: `${ev.titulo}: ${formatarBR(ev.data).slice(0, 5)} às ${ev.hora}`,
        texto: [
          `Olá, ${p.nome}! 👋`,
          "",
          `${ev.titulo} ${quando}: ${diaPorExtenso(ev.data)}, às ${ev.hora}${ev.local ? `, em ${ev.local}` : ""}.`,
          "",
          "Contamos com a sua presença!",
          ...assinatura,
        ].join("\n"),
      });
    }
  }

  // 4. Vagas vazias nos próximos 30 dias: avisa os coordenadores.
  for (const v of vagas) {
    const limite = limiteAtual(diasEntre(hoje, v.data), AVISOS_VAGA);
    if (limite === null) continue;
    const detalhe = v.faltando.length
      ? ["Ainda falta gente em:", ...v.faltando.map((f) => `• ${f}`)]
      : ["A escala deste domingo ainda não foi gerada."];
    for (const c of coordenadores) {
      envios.push({
        tipo: "vaga_vazia",
        referencia: `${v.data}:${limite}`,
        para: c.email.toLowerCase(),
        assunto: `Escala de ${formatarBR(v.data).slice(0, 5)} incompleta`,
        texto: [
          `Olá, ${c.nome}!`,
          "",
          `Domingo ${formatarBR(v.data)}:`,
          ...detalhe,
          "",
          "Abra o EasyChurch para completar a escala.",
          ...assinatura,
        ].join("\n"),
      });
    }
  }

  return envios;
}
