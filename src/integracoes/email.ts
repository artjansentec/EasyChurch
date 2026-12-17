import "server-only";
import { env } from "@/lib/env";

// Envio de e-mail. Na Fase 2 entra a implementação pela API do Gmail da igreja.
// Até lá, em desenvolvimento, o e-mail é mostrado no terminal (útil para o link de login).

export interface Email {
  para: string;
  assunto: string;
  texto: string;
}

export interface EnviadorEmail {
  enviar(email: Email): Promise<void>;
}

const console_: EnviadorEmail = {
  async enviar({ para, assunto, texto }) {
    console.info(`\n✉️  [e-mail de teste] para: ${para}\nassunto: ${assunto}\n\n${texto}\n`);
  },
};

export function enviadorEmail(): EnviadorEmail {
  if (env().NODE_ENV !== "production") return console_;
  // TODO(Fase 2): enviar pela API do Gmail com o OAuth da conta da igreja.
  throw new Error("Envio de e-mail ainda não configurado (Fase 2: Gmail da igreja).");
}
