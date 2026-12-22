import { connection } from "next/server";
import { copiaDosDados } from "@/casos-de-uso/exportar";
import { temPermissao, usuarioAtual } from "@/lib/auth";

// Cópia dos dados (.zip com CSVs). Só administrador: tem dados pessoais.
// /api fica fora do proxy de login, então a sessão é conferida aqui.
export async function GET() {
  await connection();
  const u = await usuarioAtual();
  if (!u) return new Response("Faça login.", { status: 401 });
  if (!temPermissao(u, "admin")) return new Response("Só administradores.", { status: 403 });
  const { nome, zip } = await copiaDosDados();
  return new Response(zip as BodyInit, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${nome}.zip"`,
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
