import "server-only";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { db, schema as s } from "../client";
import { curto, DIAS_ATIVIDADES, ddmm, type TipoAtividade } from "@/lib/atividades";

const limite = () => new Date(Date.now() - DIAS_ATIVIDADES * 86_400_000);

/**
 * Guarda uma atividade. Nunca lança erro: se o registro falhar, a ação do usuário continua.
 * `quem`: o coordenador logado, ou um nome (ex.: o usuário digitado na recuperação de senha).
 */
export async function registrar(quem: { id: number; nome: string } | string, tipo: TipoAtividade, acao: string) {
  try {
    await db()
      .insert(s.atividades)
      .values({
        coordenadorId: typeof quem === "string" ? null : quem.id,
        quem: curto(typeof quem === "string" ? quem : quem.nome, 60) || "?",
        tipo,
        acao: curto(acao, 300),
      });
    // Limpeza: apaga o que passou de 90 dias (índice em "quando", custa pouco).
    await db().delete(s.atividades).where(lt(s.atividades.quando, limite()));
  } catch (e) {
    console.error("Falha ao registrar atividade", e);
  }
}

export async function listarAtividades(tipo?: TipoAtividade, max = 300) {
  return db()
    .select()
    .from(s.atividades)
    .where(and(sql`${s.atividades.quando} >= ${limite().toISOString()}`, tipo ? eq(s.atividades.tipo, tipo) : undefined))
    .orderBy(desc(s.atividades.quando), desc(s.atividades.id))
    .limit(max);
}

/** "Abertura de 03/01 (Pedro)" para descrever uma vaga da escala. */
export async function descreverVaga(escalacaoId: number): Promise<string> {
  const [v] = await db()
    .select({ data: s.escalacoes.data, funcao: s.funcoes.nome, vaga: s.escalacoes.vaga, pessoa: s.pessoas.apelido })
    .from(s.escalacoes)
    .innerJoin(s.funcoes, eq(s.funcoes.id, s.escalacoes.funcaoId))
    .leftJoin(s.pessoas, eq(s.pessoas.id, s.escalacoes.pessoaId))
    .where(eq(s.escalacoes.id, escalacaoId));
  if (!v) return `vaga ${escalacaoId}`;
  return `${v.funcao}${v.vaga > 1 ? ` (vaga ${v.vaga})` : ""} de ${ddmm(v.data)}${v.pessoa ? ` (${v.pessoa})` : ""}`;
}

export async function nomeDaPessoa(id: number | null): Promise<string> {
  if (id === null) return "ninguém";
  const [p] = await db().select({ apelido: s.pessoas.apelido }).from(s.pessoas).where(eq(s.pessoas.id, id));
  return p?.apelido ?? `pessoa ${id}`;
}

/** Quem está na vaga agora (apelido). */
export async function pessoaNaVaga(escalacaoId: number): Promise<string> {
  const [v] = await db()
    .select({ pessoaId: s.escalacoes.pessoaId })
    .from(s.escalacoes)
    .where(eq(s.escalacoes.id, escalacaoId));
  return nomeDaPessoa(v?.pessoaId ?? null);
}

/** Como `registrar`, mas ignora se a mesma ação já foi registrada nos últimos `minutos` (ex.: bloqueios repetidos). */
export async function registrarSemRepetir(quem: string, tipo: TipoAtividade, acao: string, minutos = 15) {
  try {
    const [ja] = await db()
      .select({ id: s.atividades.id })
      .from(s.atividades)
      .where(
        and(
          eq(s.atividades.acao, curto(acao, 300)),
          sql`${s.atividades.quando} >= ${new Date(Date.now() - minutos * 60_000).toISOString()}`,
        ),
      )
      .limit(1);
    if (!ja) await registrar(quem, tipo, acao);
  } catch (e) {
    console.error("Falha ao registrar atividade", e);
  }
}
