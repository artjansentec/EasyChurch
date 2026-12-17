import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Verificação rápida: o app está no ar e o banco responde? */
export async function GET() {
  const inicio = Date.now();
  try {
    const sql = db();
    const [{ funcoes }] = (await sql`SELECT count(*)::int AS funcoes FROM funcoes`) as { funcoes: number }[];
    return Response.json({ ok: true, banco: "ok", funcoes, ms: Date.now() - inicio });
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "erro desconhecido";
    return Response.json({ ok: false, banco: mensagem }, { status: 503 });
  }
}
