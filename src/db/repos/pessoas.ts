import { and, asc, count, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import type { DataISO, Nivel } from "@/domain/tipos";
import { db, schema as s } from "../client";

export interface DadosPessoa {
  nome: string;
  apelido: string;
  telefone?: string | null;
  email?: string | null;
  ativo?: boolean;
  aniversario?: string | null;
}

/** Pessoas da igreja (sem os visitantes). */
export async function listarPessoas(busca?: string) {
  const filtro = busca
    ? or(ilike(s.pessoas.nome, `%${busca}%`), ilike(s.pessoas.apelido, `%${busca}%`))
    : undefined;
  return db()
    .select()
    .from(s.pessoas)
    .where(and(eq(s.pessoas.visitante, false), filtro))
    .orderBy(asc(s.pessoas.nome));
}

/** Visitante pelo nome: reaproveita se já veio antes, senão cria (inativo, fora da geração). */
export async function obterVisitante(nome: string): Promise<number> {
  const [existente] = await db()
    .select({ id: s.pessoas.id })
    .from(s.pessoas)
    .where(and(eq(s.pessoas.visitante, true), sql`lower(${s.pessoas.nome}) = lower(${nome})`));
  if (existente) return existente.id;
  const [p] = await db()
    .insert(s.pessoas)
    .values({ nome, apelido: nome, ativo: false, visitante: true })
    .returning({ id: s.pessoas.id });
  return p.id;
}

export async function buscarPessoa(id: number) {
  const [p] = await db().select().from(s.pessoas).where(eq(s.pessoas.id, id));
  if (!p) return undefined;
  const [prefs, indisp] = await Promise.all([
    db()
      .select({ funcaoId: s.preferencias.funcaoId, nivel: s.preferencias.nivel })
      .from(s.preferencias)
      .where(eq(s.preferencias.pessoaId, id)),
    db()
      .select()
      .from(s.indisponibilidades)
      .where(eq(s.indisponibilidades.pessoaId, id))
      .orderBy(asc(s.indisponibilidades.inicio)),
  ]);
  return { ...p, preferencias: prefs, indisponibilidades: indisp };
}

export async function criarPessoa(dados: DadosPessoa) {
  const [p] = await db().insert(s.pessoas).values(dados).returning({ id: s.pessoas.id });
  return p.id;
}

export async function atualizarPessoa(id: number, dados: Partial<DadosPessoa>) {
  await db().update(s.pessoas).set(dados).where(eq(s.pessoas.id, id));
}

/** Uma preferência por vez (um toque na tela). "nunca" apaga a linha: sem linha = nunca. */
export async function definirPreferencia(pessoaId: number, funcaoId: number, nivel: Nivel) {
  if (nivel === "nunca") {
    await db()
      .delete(s.preferencias)
      .where(and(eq(s.preferencias.pessoaId, pessoaId), eq(s.preferencias.funcaoId, funcaoId)));
    return;
  }
  await db()
    .insert(s.preferencias)
    .values({ pessoaId, funcaoId, nivel })
    .onConflictDoUpdate({
      target: [s.preferencias.pessoaId, s.preferencias.funcaoId],
      set: { nivel },
    });
}

export async function adicionarIndisponibilidade(
  pessoaId: number,
  inicio: DataISO,
  fim: DataISO,
  motivoInterno?: string | null,
) {
  const [r] = await db()
    .insert(s.indisponibilidades)
    .values({ pessoaId, inicio, fim, motivoInterno: motivoInterno ?? null })
    .returning({ id: s.indisponibilidades.id });
  return r.id;
}

export async function removerIndisponibilidade(id: number) {
  await db().delete(s.indisponibilidades).where(eq(s.indisponibilidades.id, id));
}

/** Lista para a tela Pessoas: preferências de cada um e quantas vezes serviu desde `desde`. */
export async function listarPessoasComResumo(desde: DataISO, ate: DataISO, busca?: string) {
  const pessoas = await listarPessoas(busca);
  if (pessoas.length === 0) return [];
  const ids = pessoas.map((p) => p.id);
  const [prefs, vezes] = await Promise.all([
    db()
      .select({ pessoaId: s.preferencias.pessoaId, funcaoId: s.preferencias.funcaoId, nivel: s.preferencias.nivel })
      .from(s.preferencias)
      .where(inArray(s.preferencias.pessoaId, ids)),
    db()
      .select({ pessoaId: s.escalacoes.pessoaId, total: count() })
      .from(s.escalacoes)
      .where(and(inArray(s.escalacoes.pessoaId, ids), gte(s.escalacoes.data, desde), lte(s.escalacoes.data, ate)))
      .groupBy(s.escalacoes.pessoaId),
  ]);
  return pessoas.map((p) => ({
    ...p,
    preferencias: Object.fromEntries(
      prefs.filter((x) => x.pessoaId === p.id).map((x) => [x.funcaoId, x.nivel]),
    ) as Record<number, Nivel>,
    vezesRecentes: vezes.find((v) => v.pessoaId === p.id)?.total ?? 0,
  }));
}

/**
 * Datas que não pode de pessoas ativas (sem visitantes) que cruzam o período.
 * Nunca traz o motivo: só quem e quando.
 */
export async function indisponiveisEntre(inicio: DataISO, fim: DataISO) {
  return db()
    .select({
      pessoaId: s.indisponibilidades.pessoaId,
      inicio: s.indisponibilidades.inicio,
      fim: s.indisponibilidades.fim,
      nome: s.pessoas.nome,
      apelido: s.pessoas.apelido,
    })
    .from(s.indisponibilidades)
    .innerJoin(s.pessoas, eq(s.pessoas.id, s.indisponibilidades.pessoaId))
    .where(
      and(
        lte(s.indisponibilidades.inicio, fim),
        gte(s.indisponibilidades.fim, inicio),
        eq(s.pessoas.ativo, true),
        eq(s.pessoas.visitante, false),
      ),
    );
}
