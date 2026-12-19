import { and, asc, eq, gte, isNotNull, lt } from "drizzle-orm";
import { somarDias } from "@/domain/datas";
import type { Atribuicao } from "@/domain/escala/carga";
import type { Contexto, DataISO, Funcao } from "@/domain/tipos";
import { db, schema as s } from "../client";

export async function listarFuncoes(): Promise<Funcao[]> {
  return db()
    .select({
      id: s.funcoes.id,
      slug: s.funcoes.slug,
      nome: s.funcoes.nome,
      emoji: s.funcoes.emoji,
      qtdPorDomingo: s.funcoes.qtdPorDomingo,
      ordem: s.funcoes.ordem,
    })
    .from(s.funcoes)
    .where(eq(s.funcoes.ativa, true))
    .orderBy(asc(s.funcoes.ordem));
}

/** Tudo o que o domínio precisa para montar ou mexer na escala. */
export async function carregarContexto(): Promise<Contexto> {
  const [funcoes, pessoas, preferencias, combinacoes, indisponibilidades] = await Promise.all([
    listarFuncoes(),
    db()
      .select({
        id: s.pessoas.id,
        nome: s.pessoas.nome,
        apelido: s.pessoas.apelido,
        ativo: s.pessoas.ativo,
        visitante: s.pessoas.visitante,
      })
      .from(s.pessoas),
    db()
      .select({
        pessoaId: s.preferencias.pessoaId,
        funcaoId: s.preferencias.funcaoId,
        nivel: s.preferencias.nivel,
      })
      .from(s.preferencias),
    db()
      .select({
        funcaoA: s.combinacoes.funcaoA,
        funcaoB: s.combinacoes.funcaoB,
        frequencia: s.combinacoes.frequencia,
      })
      .from(s.combinacoes),
    db()
      .select({
        pessoaId: s.indisponibilidades.pessoaId,
        inicio: s.indisponibilidades.inicio,
        fim: s.indisponibilidades.fim,
      })
      .from(s.indisponibilidades),
  ]);
  return { funcoes, pessoas, preferencias, combinacoes, indisponibilidades };
}

/** Titulares antes de `ate`, nas últimas `semanas` semanas (para carga e "há quanto tempo"). */
export async function carregarHistorico(ate: DataISO, semanas = 26): Promise<Atribuicao[]> {
  const linhas = await db()
    .select({
      data: s.escalacoes.data,
      funcaoId: s.escalacoes.funcaoId,
      pessoaId: s.escalacoes.pessoaId,
    })
    .from(s.escalacoes)
    .where(
      and(
        gte(s.escalacoes.data, somarDias(ate, -7 * semanas)),
        lt(s.escalacoes.data, ate),
        isNotNull(s.escalacoes.pessoaId),
      ),
    );
  return linhas.map((l) => ({ ...l, pessoaId: l.pessoaId! }));
}
