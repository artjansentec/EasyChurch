import { type NextRequest, NextResponse } from "next/server";
import { entrarComToken } from "@/casos-de-uso/login";

// Link mágico: troca o token por uma sessão e manda para o painel.
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const ok = token.length > 20 && (await entrarComToken(token));
  return NextResponse.redirect(new URL(ok ? "/" : "/login?erro=link", req.url));
}
