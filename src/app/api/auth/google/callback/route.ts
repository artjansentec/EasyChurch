import { cookies } from "next/headers";
import { after, type NextRequest, NextResponse } from "next/server";
import { conectarContaDaIgreja, entrarComGoogle, type ErroRetorno } from "@/casos-de-uso/google";
import { sincronizarEmSegundoPlano } from "@/casos-de-uso/rotina";

// Retorno do Google. Confere o state (contra CSRF) e segue conforme o modo.
export async function GET(req: NextRequest) {
  const jar = await cookies();
  const salvo = jar.get("ec_oauth")?.value ?? "";
  jar.delete({ name: "ec_oauth", path: "/api/auth/google" });
  const [state, modo] = salvo.split(".");
  const p = req.nextUrl.searchParams;
  const codigo = p.get("code");
  const destino = (caminho: string) => NextResponse.redirect(new URL(caminho, req.url));
  const falha = (erro: ErroRetorno) =>
    destino(modo === "conectar" ? `/configuracoes?google=${erro}` : `/login?erro=${erro}`);

  if (!state || p.get("state") !== state || !codigo) return falha("google");
  try {
    if (modo === "conectar") {
      const erro = await conectarContaDaIgreja(codigo, req.nextUrl.origin);
      if (erro) return falha(erro);
      after(sincronizarEmSegundoPlano);
      return destino("/configuracoes?google=conectado");
    }
    const erro = await entrarComGoogle(codigo, req.nextUrl.origin);
    return erro ? falha(erro) : destino("/");
  } catch (e) {
    console.error("OAuth Google:", (e as Error).message);
    return falha("google");
  }
}
