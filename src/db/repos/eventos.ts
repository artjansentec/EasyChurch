import { and, asc, eq, gte, lt, or, sql } from "drizzle-orm";
import { db, schema as s } from "../client";

export interface DadosEvento {
  titulo: string;
  inicio: Date;
  local?: string | null;
  descricao?: string | null;
  tipo?: string | null;
  ate?: string | null;
  serieId?: string | null;
  repeticao?: string | null;
}

/** Eventos que acontecem em [de, ate): começam no período ou, se são de vários dias, ainda estão acontecendo. */
export async function listarEventos(de: Date, ate: Date) {
  return db()
    .select()
    .from(s.eventos)
    .where(
      and(
        lt(s.eventos.inicio, ate),
        or(gte(s.eventos.inicio, de), sql`${s.eventos.ate} >= (${de.toISOString()}::timestamptz at time zone 'America/Sao_Paulo')::date`),
      ),
    )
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

/** Várias datas de uma vez (evento que se repete). */
export async function criarEventos(lista: DadosEvento[]) {
  if (lista.length === 0) return [];
  const r = await db().insert(s.eventos).values(lista).returning({ id: s.eventos.id });
  return r.map((e) => e.id);
}

/** Datas da série a partir de `desde` (inclusive), em ordem. */
export async function eventosDaSerie(serieId: string, desde: Date) {
  return db()
    .select()
    .from(s.eventos)
    .where(and(eq(s.eventos.serieId, serieId), gte(s.eventos.inicio, desde)))
    .orderBy(asc(s.eventos.inicio));
}

/** Quantas datas a série ainda tem de `desde` em diante. */
export async function contarDaSerie(serieId: string, desde: Date) {
  const [r] = await db()
    .select({ n: sql<number>`count(*)::int` })
    .from(s.eventos)
    .where(and(eq(s.eventos.serieId, serieId), gte(s.eventos.inicio, desde)));
  return r.n;
}

export async function removerDaSerie(serieId: string, desde: Date) {
  await db().delete(s.eventos).where(and(eq(s.eventos.serieId, serieId), gte(s.eventos.inicio, desde)));
}
