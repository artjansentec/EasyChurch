import { IGREJA } from "@/config/igreja";
import { diaPorExtenso } from "../datas";
import type { DataISO } from "../tipos";

// Agenda sem conta Google: o site gera um ARQUIVO (.ics) e um LINK do Google Agenda.
// O coordenador manda pela mensagem; a pessoa toca, confere e salva na agenda dela.
// Nada é enviado pelo site e nenhuma conta Google é conectada.

export interface EventoAgenda {
  /** Identificador estável: importar de novo atualiza em vez de duplicar. */
  uid: string;
  titulo: string;
  descricao: string;
  data: DataISO;
  /** Lembretes, em minutos antes do início. */
  alarmesMin: number[];
}

/** Lembretes da escala: 1 dia e 2 horas antes. Quem traz a Mensagem: também 60 e 30 dias antes. */
export function alarmesDaFuncao(slug: string): number[] {
  const dia = 24 * 60;
  return slug === "mensagem" ? [60 * dia, 30 * dia, dia, 120] : [dia, 120];
}

export function eventoDaEscala(args: {
  data: DataISO;
  funcaoId: number;
  vaga: number;
  slug: string;
  funcao: string;
  emoji: string;
}): EventoAgenda {
  const { data, funcaoId, vaga, slug, funcao, emoji } = args;
  return {
    uid: `escala-${data}-${funcaoId}-${vaga}@easychurch`,
    titulo: `${emoji} ${funcao} · ${IGREJA.nome}`,
    descricao: `Você está na escala de ${funcao} no culto de ${diaPorExtenso(data)}, às ${IGREJA.horarioCulto}. Algum imprevisto? Avise o coordenador o quanto antes.`,
    data,
    alarmesMin: alarmesDaFuncao(slug),
  };
}

// Brasília não tem horário de verão desde 2019: UTC-3 o ano todo.
const FUSO_BRASILIA_MIN = -3 * 60;

/** Início e fim em UTC no formato 20270103T130000Z. */
export function horarioUTC(data: DataISO): { inicio: string; fim: string } {
  const [h, m] = IGREJA.horaCulto.split(":").map(Number);
  const base = Date.UTC(+data.slice(0, 4), +data.slice(5, 7) - 1, +data.slice(8, 10), h, m) - FUSO_BRASILIA_MIN * 60_000;
  const fmt = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return { inicio: fmt(base), fim: fmt(base + IGREJA.duracaoCultoMin * 60_000) };
}

function escapar(t: string) {
  return t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

const bytesUtf8 = new TextEncoder();

/** Linhas de no máximo 75 bytes (regra do formato iCalendar), sem quebrar caracteres. */
function dobrar(linha: string): string {
  const partes: string[] = [];
  let atual = "";
  let bytes = 0;
  for (const ch of linha) {
    const n = bytesUtf8.encode(ch).length;
    if (bytes + n > (partes.length ? 74 : 75)) {
      partes.push(atual);
      atual = "";
      bytes = 0;
    }
    atual += ch;
    bytes += n;
  }
  partes.push(atual);
  return partes.join("\r\n ");
}

export function gerarIcs(nomeCalendario: string, eventos: EventoAgenda[], agora = new Date()): string {
  const carimbo = agora.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EasyChurch//Escala//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapar(nomeCalendario)}`,
    "X-WR-TIMEZONE:America/Sao_Paulo",
  ];
  for (const e of eventos) {
    const { inicio, fim } = horarioUTC(e.data);
    linhas.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}`,
      `DTSTAMP:${carimbo}`,
      `DTSTART:${inicio}`,
      `DTEND:${fim}`,
      `SUMMARY:${escapar(e.titulo)}`,
      `DESCRIPTION:${escapar(e.descricao)}`,
    );
    for (const min of e.alarmesMin) {
      linhas.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapar(e.titulo)}`, `TRIGGER:-PT${min}M`, "END:VALARM");
    }
    linhas.push("END:VEVENT");
  }
  linhas.push("END:VCALENDAR");
  return linhas.map(dobrar).join("\r\n") + "\r\n";
}

/** Link que abre o Google Agenda com o evento pronto: a pessoa só toca em "Salvar". */
export function linkGoogleAgenda(e: EventoAgenda): string {
  const { inicio, fim } = horarioUTC(e.data);
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.titulo,
    dates: `${inicio}/${fim}`,
    details: e.descricao,
    ctz: "America/Sao_Paulo",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}
