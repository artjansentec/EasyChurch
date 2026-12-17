import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { env } from "./env";

// Sessão em cookie httpOnly assinado (JWT HS256). Guarda só o id do coordenador.

export const COOKIE_SESSAO = "ec_sessao";
const DURACAO_DIAS = 30;

function chave() {
  return new TextEncoder().encode(env().SESSION_SECRET);
}

export async function criarSessao(coordenadorId: number) {
  const token = await new SignJWT({ cid: coordenadorId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DIAS}d`)
    .sign(chave());
  (await cookies()).set(COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACAO_DIAS * 86_400,
  });
}

export async function lerSessao(): Promise<{ coordenadorId: number } | null> {
  const token = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave(), { algorithms: ["HS256"] });
    return typeof payload.cid === "number" ? { coordenadorId: payload.cid } : null;
  } catch {
    return null;
  }
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE_SESSAO);
}
