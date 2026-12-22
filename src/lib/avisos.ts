import { somarDias } from "@/domain/datas";

// Lista de "Próximos avisos" (checklist até o bot do WhatsApp mandar sozinho).
// Cada aviso tem uma chave estável, usada para marcar como enviado.

export type Aviso =
  | { tipo: "escala"; data: string; chave: string; texto: string; pronto: boolean }
  /** `dias`: quantos dias antes do evento (0 = no dia). */
  | { tipo: "evento"; data: string; chave: string; texto: string; eventoId: number; dias: number }
  /** `mes`: "2027-01". */
  | { tipo: "aniversario"; data: string; chave: string; texto: string; mes: string };

export const chaveEscala = (domingo: string) => `escala:${domingo}`;
export const chaveLembrete = (eventoId: number, dias: number) => `ev:${eventoId}:${dias}`;
export const chaveAniversarios = (mes: string) => `aniv:${mes}`;

/** Chave válida para gravar (não aceita qualquer texto vindo do navegador). */
export function chaveValida(chave: string): boolean {
  return (
    /^escala:\d{4}-\d{2}-\d{2}$/.test(chave) || /^ev:\d{1,9}:\d{1,3}$/.test(chave) || /^aniv:\d{4}-(0[1-9]|1[0-2])$/.test(chave)
  );
}

/** Primeira linha da mensagem de lembrete. */
export function cabecaDoLembrete(dias: number): string {
  if (dias === 0) return "🔔 *É hoje!*";
  if (dias === 1) return "🔔 *É amanhã!*";
  return `⏳ *Faltam ${dias} dias!*`;
}

/** O texto do evento com a chamada do lembrete em cima. */
export function textoDoLembrete(dias: number, texto: string): string {
  return `${cabecaDoLembrete(dias)}\n\n${texto}`;
}

/**
 * Avisos de hoje em diante: a escala do próximo domingo e, para cada evento, os lembretes
 * (ex.: 30, 14, 7, 1 dia antes) e o do próprio dia. Em ordem de data.
 */
export function proximosAvisos(a: {
  hoje: string;
  escala: { data: string; pronto: boolean };
  eventos: { id: number; titulo: string; dia: string; hora: string }[];
  lembretes: readonly number[];
  /** Meses com aniversariantes ("2027-01") e o nome do mês. */
  aniversarios?: { mes: string; nome: string }[];
}): Aviso[] {
  const lista: Aviso[] = [
    {
      tipo: "escala",
      data: a.hoje,
      chave: chaveEscala(a.escala.data),
      texto: `Escala de domingo ${a.escala.data.slice(8, 10)}/${a.escala.data.slice(5, 7)}`,
      pronto: a.escala.pronto,
    },
  ];
  for (const e of a.eventos) {
    for (const dias of [...a.lembretes, 0]) {
      const data = somarDias(e.dia, -dias);
      if (data < a.hoje) continue;
      lista.push({
        tipo: "evento",
        data,
        chave: chaveLembrete(e.id, dias),
        eventoId: e.id,
        dias,
        texto: dias === 0 ? `${e.titulo} · hoje às ${e.hora}` : dias === 1 ? `${e.titulo} (amanhã)` : `Lembrete: ${e.titulo} (${dias} dias)`,
      });
    }
  }
  // Aniversariantes: no dia 1º do mês; o do mês atual continua na lista até o dia 7.
  for (const m of a.aniversarios ?? []) {
    const primeiro = `${m.mes}-01`;
    const data = primeiro >= a.hoje ? primeiro : a.hoje <= `${m.mes}-07` ? a.hoje : null;
    if (data) lista.push({ tipo: "aniversario", data, chave: chaveAniversarios(m.mes), texto: `Aniversariantes de ${m.nome}`, mes: m.mes });
  }
  return lista.sort((x, y) => x.data.localeCompare(y.data) || (x.tipo === "escala" ? -1 : 1));
}

/** Chave em português para o registro de atividades ("lembrete do evento 12 (7 dias antes)"). */
export function descreverChave(chave: string): string {
  const esc = /^escala:\d{4}-(\d{2})-(\d{2})$/.exec(chave);
  if (esc) return `da escala de ${esc[2]}/${esc[1]}`;
  const ev = /^ev:(\d+):(\d+)$/.exec(chave);
  if (ev) return ev[2] === "0" ? `do evento ${ev[1]} (no dia)` : `do evento ${ev[1]} (${ev[2]} dias antes)`;
  const an = /^aniv:(\d{4})-(\d{2})$/.exec(chave);
  if (an) return `dos aniversariantes de ${an[2]}/${an[1]}`;
  return chave;
}
