import { eq, inArray } from "drizzle-orm";
import { db, schema as s } from "../client";

export async function enviadosEntre(chaves: string[]) {
  if (chaves.length === 0) return [];
  return db().select().from(s.avisosEnviados).where(inArray(s.avisosEnviados.chave, chaves));
}

export async function marcarEnviado(chave: string, coordenadorId: number, nome: string) {
  await db()
    .insert(s.avisosEnviados)
    .values({ chave, coordenadorId, nome })
    .onConflictDoUpdate({ target: s.avisosEnviados.chave, set: { coordenadorId, nome, enviadoEm: new Date() } });
}

export async function desmarcarEnviado(chave: string) {
  await db().delete(s.avisosEnviados).where(eq(s.avisosEnviados.chave, chave));
}
