import "server-only";
import { env } from "@/lib/env";

// Envio pela API oficial do WhatsApp (Cloud API), com fetch direto, sem SDK.
// O bot só responde a quem mandou mensagem (janela de 24h): nunca puxa conversa.

const VERSAO = "v23.0";

export type Resposta = { texto: string } | { imagem: string; legenda?: string };

/** Limites da Meta: texto até 4096 letras, legenda da imagem até 1024. */
const MAX_TEXTO = 4096;
const MAX_LEGENDA = 1024;

export function botConfigurado(): boolean {
  const e = env();
  return !!(e.WHATSAPP_TOKEN && e.WHATSAPP_PHONE_ID && e.WHATSAPP_APP_SECRET && e.WHATSAPP_VERIFY_TOKEN);
}

async function chamar(corpo: Record<string, unknown>) {
  const e = env();
  const base = e.WHATSAPP_API_URL ?? "https://graph.facebook.com";
  const r = await fetch(`${base}/${VERSAO}/${e.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${e.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...corpo }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!r.ok) {
    // A resposta de erro da Meta não tem dado pessoal; o número de quem recebe não vai para o log.
    throw new Error(`WhatsApp respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`);
  }
}

/** Marca a mensagem como lida (os dois tiques azuis): mostra que o bot recebeu. */
export async function marcarComoLida(id: string) {
  await chamar({ status: "read", message_id: id }).catch(() => {});
}

/** Manda as respostas em ordem. Legenda longa demais vira uma mensagem de texto separada. */
export async function enviar(para: string, respostas: Resposta[]) {
  for (const r of respostas) {
    if ("imagem" in r) {
      const cabe = r.legenda && r.legenda.length <= MAX_LEGENDA;
      await chamar({ to: para, type: "image", image: { link: r.imagem, ...(cabe ? { caption: r.legenda } : {}) } });
      if (r.legenda && !cabe) await enviarTexto(para, r.legenda);
    } else {
      await enviarTexto(para, r.texto);
    }
  }
}

async function enviarTexto(para: string, texto: string) {
  await chamar({ to: para, type: "text", text: { body: texto.slice(0, MAX_TEXTO), preview_url: true } });
}
