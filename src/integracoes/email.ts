import "server-only";
import { IGREJA } from "@/config/igreja";
import { env } from "@/lib/env";
import { chamarGoogle, contaDaIgreja, ErroGoogle } from "./google/oauth";

// Envio de e-mail pelo Gmail da conta da igreja (API do Gmail, grátis).
// Em desenvolvimento, sem a conta conectada, o e-mail é mostrado no terminal.

export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

export interface EnviadorEmail {
  enviar(email: Email): Promise<void>;
}

const terminal: EnviadorEmail = {
  async enviar({ para, assunto, texto }) {
    console.info(`\n✉️  [e-mail de teste] para: ${para}\nassunto: ${assunto}\n\n${texto}\n`);
  },
};

const b64 = (t: string) => Buffer.from(t, "utf8").toString("base64");

/** Monta a mensagem no formato que o Gmail espera (RFC 2822, UTF-8). */
export function montarMensagem(de: string, { para, assunto, texto }: Email): string {
  const linhas = [
    `From: =?UTF-8?B?${b64(`EasyChurch · ${IGREJA.nome}`)}?= <${de}>`,
    `To: ${para}`,
    `Subject: =?UTF-8?B?${b64(assunto)}?=`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(texto).replace(/.{76}/g, "$&\r\n"),
  ];
  return Buffer.from(linhas.join("\r\n"), "utf8").toString("base64url");
}

function gmail(de: string): EnviadorEmail {
  return {
    async enviar(email) {
      const r = await chamarGoogle("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        method: "POST",
        body: JSON.stringify({ raw: montarMensagem(de, email) }),
      });
      if (!r.ok) {
        const json = await r.json().catch(() => ({}));
        throw new ErroGoogle(`gmail: ${json.error?.message ?? r.status}`);
      }
    },
  };
}

export async function enviadorEmail(): Promise<EnviadorEmail> {
  const conta = await contaDaIgreja();
  if (conta) return gmail(conta.email);
  if (env().NODE_ENV !== "production") return terminal;
  throw new ErroGoogle("conecte a conta Google da igreja em Configurações para enviar e-mails", "desconectada");
}
