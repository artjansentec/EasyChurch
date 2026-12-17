import { type NextRequest, NextResponse } from "next/server";

// Checagem otimista: sem cookie de sessão, vai para o login.
// A verificação de verdade (assinatura e permissão) acontece em src/lib/auth.ts.
export function proxy(req: NextRequest) {
  if (!req.cookies.has("ec_sessao")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  // Tudo, menos login, APIs (têm a própria proteção) e arquivos estáticos (com extensão).
  matcher: ["/((?!login|api|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)"],
};
