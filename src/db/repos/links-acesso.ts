import { and, eq, gt, isNull, lt, or, sql } from "drizzle-orm";
import { db, schema as s } from "../client";

const l = s.linksAcesso;

/**
 * Novo link para o coordenador. Os links dele ainda não usados deixam de valer (só o último vale).
 * Também apaga os antigos (usados ou vencidos há mais de 30 dias).
 */
export async function criarLinkAcesso(dados: { coordenadorId: number; criadoPor: number; tokenHash: string; expiraEm: Date }) {
  await db()
    .delete(l)
    .where(
      or(
        and(eq(l.coordenadorId, dados.coordenadorId), isNull(l.usadoEm)),
        lt(l.expiraEm, sql`now() - interval '30 days'`),
      ),
    );
  await db().insert(l).values(dados);
}

/** Link que ainda vale (não usado, não vencido, coordenador ativo): para mostrar a página. */
export async function linkValido(tokenHash: string) {
  const [r] = await db()
    .select({ coordenadorId: l.coordenadorId, usuario: s.coordenadores.usuario, nome: s.pessoas.nome })
    .from(l)
    .innerJoin(s.coordenadores, eq(s.coordenadores.id, l.coordenadorId))
    .innerJoin(s.pessoas, eq(s.pessoas.id, s.coordenadores.pessoaId))
    .where(and(eq(l.tokenHash, tokenHash), isNull(l.usadoEm), gt(l.expiraEm, sql`now()`), eq(s.coordenadores.ativo, true)));
  return r;
}

/** Gasta o link (uma vez só, mesmo com dois cliques ao mesmo tempo). Devolve de quem era. */
export async function usarLink(tokenHash: string): Promise<number | undefined> {
  const [r] = await db()
    .update(l)
    .set({ usadoEm: sql`now()` })
    .where(and(eq(l.tokenHash, tokenHash), isNull(l.usadoEm), gt(l.expiraEm, sql`now()`)))
    .returning({ coordenadorId: l.coordenadorId });
  return r?.coordenadorId;
}
