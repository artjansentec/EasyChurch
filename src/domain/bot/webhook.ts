import { createHmac, timingSafeEqual } from "node:crypto";

// Partes do webhook do WhatsApp que não dependem de rede nem de banco (testadas em tests/bot.test.ts).

/**
 * Confere o cabeçalho X-Hub-Signature-256 ("sha256=<hex>"): HMAC-SHA256 do corpo cru com o
 * App Secret do app da Meta. Sem isso, qualquer um poderia mandar comandos fingindo ser a Meta.
 */
export function assinaturaValida(corpo: string, cabecalho: string | null, segredo: string): boolean {
  if (!cabecalho?.startsWith("sha256=") || !segredo) return false;
  const recebida = Buffer.from(cabecalho.slice(7), "hex");
  const esperada = createHmac("sha256", segredo).update(corpo, "utf8").digest();
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
}

export interface MensagemRecebida {
  /** Id da mensagem (wamid): a Meta pode mandar a mesma mais de uma vez. */
  id: string;
  /** Número de quem mandou, só dígitos com DDI (wa_id). */
  de: string;
  texto: string;
}

/** Tira as mensagens de texto do corpo do webhook. O resto (status de entrega, figurinhas, áudio…) é ignorado. */
export function extrairMensagens(corpo: unknown): MensagemRecebida[] {
  const lista: MensagemRecebida[] = [];
  const c = corpo as { object?: string; entry?: { changes?: { field?: string; value?: { messages?: unknown[] } }[] }[] };
  if (c?.object !== "whatsapp_business_account" || !Array.isArray(c.entry)) return lista;
  for (const entrada of c.entry) {
    for (const mudanca of entrada?.changes ?? []) {
      if (mudanca?.field !== "messages") continue;
      for (const m of mudanca.value?.messages ?? []) {
        const msg = m as { id?: unknown; from?: unknown; type?: unknown; text?: { body?: unknown } };
        if (typeof msg.id !== "string" || typeof msg.from !== "string" || !/^\d{8,15}$/.test(msg.from)) continue;
        if (msg.type !== "text" || typeof msg.text?.body !== "string") continue;
        lista.push({ id: msg.id, de: msg.from, texto: msg.text.body.slice(0, 500) });
      }
    }
  }
  return lista;
}

/**
 * Formas do mesmo número para procurar no cadastro. No Brasil, a Meta às vezes manda o celular
 * sem o nono dígito (55 31 9999-9999) e o cadastro pode estar com ele (55 31 9 9999-9999), ou o contrário.
 */
export function variantesDoNumero(numero: string): string[] {
  const n = numero.replace(/\D/g, "");
  const v = new Set([n]);
  if (n.startsWith("55")) {
    if (n.length === 13 && n[4] === "9") v.add(n.slice(0, 4) + n.slice(5));
    if (n.length === 12 && /[6-9]/.test(n[4])) v.add(`${n.slice(0, 4)}9${n.slice(4)}`);
  }
  return [...v];
}

/** Final do número, para o registro de atividades (sem guardar o número inteiro). */
export const finalDoNumero = (numero: string) => numero.slice(-4);
