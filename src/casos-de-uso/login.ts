import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { consumirToken, coordenadorPorEmail, guardarToken } from "@/db/repos/coordenadores";
import { enviadorEmail } from "@/integracoes/email";
import { env } from "@/lib/env";
import { criarSessao } from "@/lib/session";

const VALIDADE_MIN = 15;

function hash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Envia o link mágico se o e-mail for de um coordenador.
 * Não informa se o e-mail existe: a tela mostra sempre a mesma mensagem.
 */
export async function pedirLink(email: string): Promise<void> {
  const coord = await coordenadorPorEmail(email);
  if (!coord) return;
  const token = randomBytes(32).toString("base64url");
  await guardarToken(hash(token), coord.emailLogin, new Date(Date.now() + VALIDADE_MIN * 60_000));
  const link = `${env().APP_URL}/api/auth/verificar?token=${token}`;
  await (await enviadorEmail()).enviar({
    para: coord.emailLogin,
    assunto: "Seu link de acesso ao EasyChurch",
    texto: `Olá, ${coord.nome}!\n\nPara entrar no painel, abra o link abaixo (vale por ${VALIDADE_MIN} minutos e só funciona uma vez):\n\n${link}\n\nSe não foi você que pediu, ignore este e-mail.`,
  });
}

/** Troca o token do link por uma sessão. Devolve false se o link for inválido ou vencido. */
export async function entrarComToken(token: string): Promise<boolean> {
  const email = await consumirToken(hash(token));
  if (!email) return false;
  const coord = await coordenadorPorEmail(email);
  if (!coord) return false;
  await criarSessao(coord.id);
  return true;
}
