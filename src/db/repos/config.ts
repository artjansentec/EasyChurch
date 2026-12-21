import { eq } from "drizzle-orm";
import { db, schema as s } from "../client";

/** Valores soltos guardados na tabela config (chave → texto). */
export async function lerConfig(chave: string): Promise<string | undefined> {
  const [c] = await db().select().from(s.config).where(eq(s.config.chave, chave));
  return c?.valor;
}

export async function gravarConfig(chave: string, valor: string) {
  await db().insert(s.config).values({ chave, valor }).onConflictDoUpdate({ target: s.config.chave, set: { valor } });
}
