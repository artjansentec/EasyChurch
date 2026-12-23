// Formatos do banner: feed (padrão), status do WhatsApp e quadrado. Mesmo fundo (recortado) e texto.

export const FORMATOS = {
  feed: { rotulo: "Feed", detalhe: "4:5", largura: 1080, altura: 1350 },
  status: { rotulo: "Status", detalhe: "9:16", largura: 1080, altura: 1920 },
  quadrado: { rotulo: "Quadrado", detalhe: "1:1", largura: 1080, altura: 1080 },
} as const;
export type Formato = keyof typeof FORMATOS;

export function ehFormato(v: unknown): v is Formato {
  return typeof v === "string" && v in FORMATOS;
}

/** Lê ?formato= do endereço; qualquer outra coisa vira "feed". */
export function formatoDaUrl(url: string): Formato {
  const f = new URL(url).searchParams.get("formato");
  return ehFormato(f) ? f : "feed";
}

/** "?formato=status" (vazio no feed, para manter os endereços antigos). */
export const sufixoFormato = (f: Formato) => (f === "feed" ? "" : `?formato=${f}`);

/** Nome do arquivo baixado: "evento-5.png", "evento-5-status.png". */
export const nomeComFormato = (base: string, f: Formato) => `${base}${f === "feed" ? "" : `-${f}`}.png`;
