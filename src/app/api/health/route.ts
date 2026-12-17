import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db/client";

/** Verificação rápida: o app está no ar e o banco responde? */
export async function GET() {
  await connection();
  const inicio = Date.now();
  try {
    const r = await db().execute(sql`select count(*)::int as funcoes from funcoes`);
    const funcoes = (r.rows[0] as { funcoes: number }).funcoes;
    return Response.json({ ok: true, banco: "ok", funcoes, ms: Date.now() - inicio });
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "erro desconhecido";
    return Response.json({ ok: false, banco: mensagem }, { status: 503 });
  }
}
