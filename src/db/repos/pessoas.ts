import { and, asc, eq, ilike, or } from "drizzle-orm";
import type { DataISO, Nivel } from "@/domain/tipos";
import { db, schema as s } from "../client";

export interface DadosPessoa {
  nome: string;
  apelido: string;
  telefone?: string | null;
  email?: string | null;
  ativo?: boolean;
}

export async function listarPessoas(busca?: string) {
  const filtro = busca
    ? or(ilike(s.pessoas.nome, `%${busca}%`), ilike(s.pessoas.apelido, `%${busca}%`))
    : undefined;
  return db().select().from(s.pessoas).where(filtro).orderBy(asc(s.pessoas.nome));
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
