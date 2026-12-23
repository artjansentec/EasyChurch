import "server-only";
import { lt } from "drizzle-orm";
import { db, schema as s } from "../client";

/**
 * Guarda o id da mensagem. Devolve false se ela já tinha chegado (a Meta reenvia quando
 * demora a ter resposta): assim o bot não responde nem registra a falta duas vezes.
 */
export async function primeiraVez(id: string): Promise<boolean> {
  const novas = await db()
    .insert(s.mensagensBot)
    .values({ id })
    .onConflictDoNothing()
    .returning({ id: s.mensagensBot.id });
  // Limpeza: a Meta não reenvia depois de alguns dias.
  await db().delete(s.mensagensBot).where(lt(s.mensagensBot.recebidaEm, new Date(Date.now() - 7 * 86_400_000)));
  return novas.length > 0;
}
