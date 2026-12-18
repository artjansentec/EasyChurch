import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { googleConfigurado, type ModoOAuth, urlDeAutorizacao } from "@/integracoes/google/oauth";

// Início do OAuth: ?modo=entrar (login) ou ?modo=conectar (conta da igreja).
export async function GET(req: NextRequest) {
  const modo: ModoOAuth = req.nextUrl.searchParams.get("modo") === "conectar" ? "conectar" : "entrar";
  if (!googleConfigurado()) {
    return NextResponse.redirect(new URL(modo === "entrar" ? "/login?erro=google-off" : "/configuracoes?google=off", req.url));
  }
  const state = randomBytes(24).toString("base64url");
  (await cookies()).set("ec_oauth", `${state}.${modo}`, {
    httpOnly: true,
    secure: req.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/api/auth/google",
    maxAge: 600,
  });
  return NextResponse.redirect(urlDeAutorizacao(modo, state, req.nextUrl.origin));
}
