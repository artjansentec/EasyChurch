import "server-only";
import { apagarConfig, gravarConfig, lerConfig } from "@/db/repos/config";
import { cifrar, decifrar } from "@/lib/cripto";
import { env } from "@/lib/env";

// OAuth do Google, direto pela API REST (sem a biblioteca googleapis, que é pesada).
// Dois usos:
//  - "entrar": coordenador faz login com a conta Google dele (só e-mail e nome);
//  - "conectar": o administrador liga a conta Google DA IGREJA, que envia os convites
//    da agenda e os e-mails. O refresh token dela fica no banco, criptografado.

export type ModoOAuth = "entrar" | "conectar";

const ESCOPOS: Record<ModoOAuth, string[]> = {
  entrar: ["openid", "email", "profile"],
  conectar: [
    "openid",
    "email",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/gmail.send",
  ],
};

export const ESCOPOS_IGREJA = ESCOPOS.conectar.slice(2);

export function googleConfigurado(): boolean {
  const e = env();
  return Boolean(e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET);
}

function credenciais() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env();
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    throw new Error("Google não configurado: defina GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET.");
  }
  return { id: GOOGLE_CLIENT_ID, segredo: GOOGLE_CLIENT_SECRET };
}

export function urlDeRetorno(origem: string) {
  return `${origem}/api/auth/google/callback`;
}

export function urlDeAutorizacao(modo: ModoOAuth, state: string, origem: string, dica?: string) {
  const p = new URLSearchParams({
    client_id: credenciais().id,
    redirect_uri: urlDeRetorno(origem),
    response_type: "code",
    scope: ESCOPOS[modo].join(" "),
    state,
    prompt: modo === "conectar" ? "consent select_account" : "select_account",
  });
  if (modo === "conectar") p.set("access_type", "offline");
  if (dica) p.set("login_hint", dica);
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

interface RespostaToken {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  scope: string;
}

async function pedirToken(corpo: Record<string, string>): Promise<RespostaToken> {
  const { id, segredo } = credenciais();
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: segredo, ...corpo }),
  });
  const json = await r.json();
  if (!r.ok) throw new ErroGoogle(`token: ${json.error ?? r.status}`, json.error);
  return json;
}

export class ErroGoogle extends Error {
  constructor(
    mensagem: string,
    readonly codigo?: string,
  ) {
    super(`Google: ${mensagem}`);
  }
}

export async function trocarCodigo(codigo: string, origem: string) {
  return pedirToken({ code: codigo, grant_type: "authorization_code", redirect_uri: urlDeRetorno(origem) });
}

export async function perfil(accessToken: string) {
  const r = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) throw new ErroGoogle(`perfil: ${r.status}`);
  const p = (await r.json()) as { email?: string; email_verified?: boolean; name?: string };
  if (!p.email || !p.email_verified) throw new ErroGoogle("e-mail não verificado");
  return { email: p.email.toLowerCase(), nome: p.name ?? p.email.split("@")[0] };
}

// --- Conta da igreja -------------------------------------------------------

const CHAVES = ["google_conta", "google_refresh", "google_erro", "google_conectado_em"] as const;

export async function contaDaIgreja() {
  const c = await lerConfig([...CHAVES]);
  return c.google_conta && c.google_refresh
    ? { email: c.google_conta, conectadaEm: c.google_conectado_em ?? null, erro: c.google_erro ?? null }
    : null;
}

export async function salvarContaDaIgreja(email: string, refreshToken: string) {
  await apagarConfig(["google_erro"]);
  await gravarConfig({
    google_conta: email,
    google_refresh: cifrar(refreshToken),
    google_conectado_em: new Date().toISOString(),
  });
  cache = undefined;
}

export async function desconectarContaDaIgreja() {
  const c = await lerConfig(["google_refresh"]);
  if (c.google_refresh) {
    try {
      const token = decifrar(c.google_refresh);
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST" });
    } catch {
      // Se não der para revogar no Google, apaga do banco mesmo assim.
    }
  }
  await apagarConfig([...CHAVES]);
  cache = undefined;
}

let cache: { token: string; expira: number } | undefined;

/** Access token da conta da igreja (renovado pelo refresh token quando vence). */
export async function tokenDaIgreja(): Promise<string> {
  if (cache && cache.expira > Date.now() + 60_000) return cache.token;
  const c = await lerConfig(["google_refresh"]);
  if (!c.google_refresh) throw new ErroGoogle("a conta Google da igreja não está conectada", "desconectada");
  try {
    const t = await pedirToken({ refresh_token: decifrar(c.google_refresh), grant_type: "refresh_token" });
    cache = { token: t.access_token, expira: Date.now() + t.expires_in * 1000 };
    return t.access_token;
  } catch (e) {
    if (e instanceof ErroGoogle && e.codigo === "invalid_grant") {
      await gravarConfig({ google_erro: "O acesso foi revogado ou venceu. Conecte a conta de novo." });
    }
    throw e;
  }
}

/** Chamada autenticada às APIs do Google com a conta da igreja. */
export async function chamarGoogle(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await tokenDaIgreja();
  return fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
  });
}
