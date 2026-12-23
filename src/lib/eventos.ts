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

const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** "16/01" ou, de vários dias, "16 a 18/01" (mesmo mês) / "30/12 a 02/01". */
export function periodoDoEvento(dia: string, ate?: string | null): string {
  if (!ate || ate <= dia) return ddmm(dia);
  return dia.slice(0, 7) === ate.slice(0, 7) ? `${dia.slice(8, 10)} a ${ddmm(ate)}` : `${ddmm(dia)} a ${ddmm(ate)}`;
}

/** Linha de data do banner e da mensagem: "16/01 às 19h" ou "16 a 18/01 · início 19h". */
export function quandoDoEvento(dia: string, hora: string, ate?: string | null): string {
  return ate && ate > dia ? `${periodoDoEvento(dia, ate)} · início ${hora}` : `${ddmm(dia)} às ${hora}`;
}

/** Texto pronto para a Comunidade do WhatsApp. `quando` vem de quandoDoEvento. */
export function textoDoEvento(e: {
  titulo: string;
  tipo?: string | null;
  quando: string;
  local?: string | null;
  descricao?: string | null;
}): string {
  const chamada = chamadaDoEvento(e.tipo);
  // Não repete o tipo quando o título já diz ("Liga de jovens de janeiro").
  const cabeca = e.titulo.toLowerCase().includes(chamada.toLowerCase()) ? e.titulo : `${chamada}: ${e.titulo}`;
  return [
    `📣 *${cabeca}*`,
    "",
    `🗓️ ${e.quando}`,
    e.local ? `📍 ${e.local}` : null,
    e.descricao ? `\n${e.descricao}` : null,
    "",
    "Contamos com a sua presença! 🙏",
  ]
    .filter((l) => l !== null)
    .join("\n");
}

/** Data no fuso de Brasília (AAAA-MM-DD) de um horário do banco. */
export const diaBR = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** "19h" ou "19h30" no fuso de Brasília. */
export const horaBR = (d: Date) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(d).replace(":00", "h").replace(":", "h");
