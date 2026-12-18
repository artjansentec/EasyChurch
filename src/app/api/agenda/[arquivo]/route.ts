import { connection } from "next/server";
import { arquivoDaAgenda } from "@/casos-de-uso/agenda";

// Arquivo da agenda (.ics) de um link assinado. Abrir no celular adiciona as datas,
// com os lembretes, na agenda da pessoa (Google, Apple ou outra).
export async function GET(_req: Request, ctx: RouteContext<"/api/agenda/[arquivo]">) {
  await connection();
  const { arquivo } = await ctx.params;
  const r = await arquivoDaAgenda(arquivo);
  if (!r) return new Response("Link inválido ou a escala mudou. Peça um novo ao coordenador.", { status: 404 });
  return new Response(r.ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${r.nome}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
