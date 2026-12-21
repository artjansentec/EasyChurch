import { and, asc, eq, gte, lt } from "drizzle-orm";
import { db, schema as s } from "../client";

export interface DadosEvento {
  titulo: string;
  inicio: Date;
  local?: string | null;
  descricao?: string | null;
  tipo?: string | null;
}

/** Eventos com início em [de, ate). */
export async function listarEventos(de: Date, ate: Date) {
  return db()
    .select()
    .from(s.eventos)
    .where(and(gte(s.eventos.inicio, de), lt(s.eventos.inicio, ate)))
    .orderBy(asc(s.eventos.inicio));
}

export async function buscarEvento(id: number) {
  const [e] = await db().select().from(s.eventos).where(eq(s.eventos.id, id));
  return e;
}

export async function criarEvento(dados: DadosEvento) {
  const [e] = await db().insert(s.eventos).values(dados).returning({ id: s.eventos.id });
  return e.id;
}

export async function atualizarEvento(id: number, dados: Partial<DadosEvento>) {
  await db().update(s.eventos).set(dados).where(eq(s.eventos.id, id));
}

export async function removerEvento(id: number) {
  await db().delete(s.eventos).where(eq(s.eventos.id, id));
}
