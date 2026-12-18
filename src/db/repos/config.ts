import { inArray } from "drizzle-orm";
import { db, schema as s } from "../client";

// Configurações guardadas no banco (chave → valor).

export async function lerConfig<K extends string>(chaves: K[]): Promise<Partial<Record<K, string>>> {
  const linhas = await db().select().from(s.config).where(inArray(s.config.chave, chaves));
  return Object.fromEntries(linhas.map((l) => [l.chave, l.valor])) as Partial<Record<K, string>>;
}

export async function gravarConfig(valores: Record<string, string>) {
  const linhas = Object.entries(valores).map(([chave, valor]) => ({ chave, valor }));
  if (!linhas.length) return;
  for (const l of linhas) {
    await db()
      .insert(s.config)
      .values(l)
      .onConflictDoUpdate({ target: s.config.chave, set: { valor: l.valor } });
  }
}

export async function apagarConfig(chaves: string[]) {
  if (chaves.length) await db().delete(s.config).where(inArray(s.config.chave, chaves));
}
