import { somarDias } from "@/domain/datas";

// Lista de "Próximos avisos" (checklist até o bot do WhatsApp mandar sozinho).
// Cada aviso tem uma chave estável, usada para marcar como enviado.

export type Aviso =
  | { tipo: "escala"; data: string; chave: string; texto: string; pronto: boolean }
  /** `dias`: quantos dias antes do evento (0 = no dia). */
  | { tipo: "evento"; data: string; chave: string; texto: string; eventoId: number; dias: number };

export const chaveEscala = (domingo: string) => `escala:${domingo}`;
export const chaveLembrete = (eventoId: number, dias: number) => `ev:${eventoId}:${dias}`;

/** Chave válida para gravar (não aceita qualquer texto vindo do navegador). */
export function chaveValida(chave: string): boolean {
  return /^escala:\d{4}-\d{2}-\d{2}$/.test(chave) || /^ev:\d{1,9}:\d{1,3}$/.test(chave);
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
  return lista.sort((x, y) => x.data.localeCompare(y.data) || (x.tipo === "escala" ? -1 : 1));
}
