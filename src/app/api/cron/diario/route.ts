import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { rodarRotina } from "@/casos-de-uso/rotina";
import { env } from "@/lib/env";

export const maxDuration = 60;

// Rotina diária (Vercel Cron, 08:00 de Brasília). A Vercel manda "Authorization: Bearer CRON_SECRET".
export async function GET(req: Request) {
  await connection();
  const segredo = env().CRON_SECRET;
  const recebido = Buffer.from(req.headers.get("authorization") ?? "");
  const esperado = Buffer.from(`Bearer ${segredo}`);
  if (!segredo || recebido.length !== esperado.length || !timingSafeEqual(recebido, esperado)) {
    return new Response("Não autorizado", { status: 401 });
  }
  const r = await rodarRotina();
  return Response.json(r, { status: r.erro ? 500 : 200 });
}
