import { after } from "next/server";
import { responder } from "@/casos-de-uso/bot";
import { registrarSemRepetir } from "@/db/repos/atividades";
import { primeiraVez } from "@/db/repos/bot";
import { coordenadorPorTelefone } from "@/db/repos/coordenadores";
import { assinaturaValida, extrairMensagens, finalDoNumero, variantesDoNumero, type MensagemRecebida } from "@/domain/bot/webhook";
import { botConfigurado, enviar, marcarComoLida } from "@/integracoes/whatsapp";
import { env } from "@/lib/env";

// Webhook do bot do WhatsApp (Cloud API). Fora do proxy de login: a segurança aqui é a
// assinatura da Meta + o número estar cadastrado num coordenador ativo.

/** A Meta confere o endereço uma vez, ao configurar o webhook. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token = env().WHATSAPP_VERIFY_TOKEN;
  if (token && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === token) {
    return new Response(q.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Proibido", { status: 403 });
}

export async function POST(req: Request) {
  if (!botConfigurado()) return new Response("Bot não configurado", { status: 503 });
  const corpo = await req.text();
  if (!assinaturaValida(corpo, req.headers.get("x-hub-signature-256"), env().WHATSAPP_APP_SECRET!)) {
    return new Response("Assinatura inválida", { status: 401 });
  }
  let mensagens: MensagemRecebida[] = [];
  try {
    mensagens = extrairMensagens(JSON.parse(corpo));
  } catch {
    return new Response("JSON inválido", { status: 400 });
  }
  // Responde 200 logo (senão a Meta reenvia) e trata as mensagens depois.
  after(async () => {
    for (const m of mensagens) await tratar(m);
  });
  return new Response("ok");
}

async function tratar(m: MensagemRecebida) {
  try {
    if (!(await primeiraVez(m.id))) return;
    const coordenador = await coordenadorPorTelefone(variantesDoNumero(m.de));
    if (!coordenador) {
      // Número não autorizado: não responde nada. Fica só o final do número no registro.
      await registrarSemRepetir(
        "WhatsApp",
        "acesso",
        `Mensagem de número não cadastrado (final ${finalDoNumero(m.de)}) ignorada pelo bot`,
        60,
      );
      return;
    }
    await marcarComoLida(m.id);
    const respostas = await responder(m.texto, coordenador).catch((e) => {
      console.error("Bot: erro ao responder", e);
      return [{ texto: "Deu um erro aqui. Tente de novo daqui a pouco ou use o painel." }];
    });
    await enviar(m.de, respostas);
  } catch (e) {
    console.error("Bot: erro ao tratar mensagem", e);
  }
}
