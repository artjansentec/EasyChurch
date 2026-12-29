import { createHash, randomBytes } from "node:crypto";

// Link de acesso (o administrador gera para quem esqueceu a senha). Regras separadas para teste.

/** Quanto tempo o link vale depois de gerado. */
export const VALIDADE_HORAS = 24;

/** Token novo: 32 bytes aleatórios em base64url (43 caracteres). Impossível de adivinhar. */
export function gerarToken(): string {
  return randomBytes(32).toString("base64url");
}

/** O banco guarda só isto: quem lê o banco não consegue montar o link. */
export function hashDoToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Recusa logo o que nem tem a forma de um token (antes de ir ao banco). */
export function tokenComFormatoValido(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

/** Mensagem pronta para mandar à pessoa (nunca mostra a senha, porque não existe uma). */
export function mensagemDoLink(nome: string, url: string): string {
  const primeiro = nome.trim().split(/\s+/)[0] || nome;
  return (
    `Olá, ${primeiro}! Este é o seu link para entrar no EasyChurch e criar uma senha nova:\n${url}\n\n` +
    `Ele vale por ${VALIDADE_HORAS} horas e só uma vez. Não passe para ninguém.`
  );
}

/** Link do WhatsApp com a mensagem já escrita (com o número, abre a conversa da pessoa). */
export function linkDoWhatsapp(texto: string, telefone?: string | null): string {
  const numero = (telefone ?? "").replace(/\D/g, "");
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
