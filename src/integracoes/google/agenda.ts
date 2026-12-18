import "server-only";
import { IGREJA } from "@/config/igreja";
import { diaPorExtenso, somarDias } from "@/domain/datas";
import type { DataISO } from "@/domain/tipos";
import { chamarGoogle, ErroGoogle } from "./oauth";

// Convites no Google Agenda da conta da igreja. Cada vaga vira um evento com a pessoa
// como convidada; o Google manda o convite e os lembretes (sendUpdates=all).

const BASE = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

export interface Convite {
  data: DataISO;
  funcao: string;
  emoji: string;
  nome: string;
  email: string;
}

function horario(data: DataISO) {
  const [h, m] = IGREJA.horaCulto.split(":").map(Number);
  const fimMin = h * 60 + m + IGREJA.duracaoCultoMin;
  const fimData = fimMin >= 24 * 60 ? somarDias(data, 1) : data;
  const hh = (n: number) => String(Math.floor((n % (24 * 60)) / 60)).padStart(2, "0");
  const mm = (n: number) => String(n % 60).padStart(2, "0");
  return {
    start: { dateTime: `${data}T${hh(h * 60 + m)}:${mm(m)}:00`, timeZone: "America/Sao_Paulo" },
    end: { dateTime: `${fimData}T${hh(fimMin)}:${mm(fimMin)}:00`, timeZone: "America/Sao_Paulo" },
  };
}

export async function criarConvite(c: Convite): Promise<string> {
  const corpo = {
    summary: `${c.emoji} ${c.funcao} · ${IGREJA.nome}`,
    description: [
      `Olá, ${c.nome}!`,
      "",
      `Você está na escala de ${c.funcao} no culto de ${diaPorExtenso(c.data)}, às ${IGREJA.horarioCulto}.`,
      "Algum imprevisto? Avise o coordenador o quanto antes.",
      "",
      "Convite enviado automaticamente pelo EasyChurch.",
    ].join("\n"),
    ...horario(c.data),
    attendees: [{ email: c.email, displayName: c.nome }],
    guestsCanSeeOtherGuests: false,
    guestsCanInviteOthers: false,
    reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 24 * 60 }, { method: "popup", minutes: 120 }] },
  };
  const r = await chamarGoogle(`${BASE}?sendUpdates=all`, { method: "POST", body: JSON.stringify(corpo) });
  const json = await r.json();
  if (!r.ok) throw new ErroGoogle(`agenda: ${json.error?.message ?? r.status}`);
  return json.id as string;
}

/** Apaga o evento e avisa o convidado do cancelamento. Evento já apagado conta como sucesso. */
export async function apagarConvite(googleEventId: string): Promise<void> {
  const r = await chamarGoogle(`${BASE}/${encodeURIComponent(googleEventId)}?sendUpdates=all`, { method: "DELETE" });
  if (!r.ok && r.status !== 404 && r.status !== 410) {
    const json = await r.json().catch(() => ({}));
    throw new ErroGoogle(`agenda: ${json.error?.message ?? r.status}`);
  }
}
