// Tipos de evento da igreja: definem a chamada do banner ("Liga de jovens") e
// a ocasião sugerida quando o fundo é gerado por IA para o evento.
import { type FinalidadeFundo, OCASIOES } from "./fundo-ia";

export type TipoEvento = Exclude<FinalidadeFundo, "culto">;

export const TIPOS_EVENTO = (Object.keys(OCASIOES) as FinalidadeFundo[]).filter(
  (o): o is TipoEvento => o !== "culto",
);

export function ehTipoEvento(v: unknown): v is TipoEvento {
  return typeof v === "string" && (TIPOS_EVENTO as string[]).includes(v);
}

/** Nome do tipo na tela (o "outro" vira "Outro evento"). */
export function rotuloDoTipo(tipo: TipoEvento): string {
  return tipo === "evento" ? "Outro evento" : OCASIOES[tipo].rotulo;
}

/** Chamada em cima do título do banner. */
export function chamadaDoEvento(tipo: string | null | undefined): string {
  return ehTipoEvento(tipo) && tipo !== "evento" ? OCASIOES[tipo].rotulo : "Evento especial";
}

/** Texto pronto para a Comunidade do WhatsApp. */
export function textoDoEvento(e: {
  titulo: string;
  tipo?: string | null;
  dia: string;
  hora: string;
  local?: string | null;
  descricao?: string | null;
}): string {
  const chamada = chamadaDoEvento(e.tipo);
  // Não repete o tipo quando o título já diz ("Liga de jovens de janeiro").
  const cabeca = e.titulo.toLowerCase().includes(chamada.toLowerCase()) ? e.titulo : `${chamada}: ${e.titulo}`;
  return [
    `📣 *${cabeca}*`,
    "",
    `🗓️ ${e.dia} às ${e.hora}`,
    e.local ? `📍 ${e.local}` : null,
    e.descricao ? `\n${e.descricao}` : null,
    "",
    "Contamos com a sua presença! 🙏",
  ]
    .filter((l) => l !== null)
    .join("\n");
}
