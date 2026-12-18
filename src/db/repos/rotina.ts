import { and, asc, eq, gte, inArray, isNotNull, lte, ne } from "drizzle-orm";
import type { DataISO } from "@/domain/tipos";
import { db, schema as s } from "../client";

// Consultas da rotina diária (convites da agenda e lembretes por e-mail).

/** Titulares a partir de `inicio`, com função e contato (só quem tem e-mail interessa para a rotina). */
export async function escaladosComContato(inicio: DataISO, fim: DataISO) {
  return db()
    .select({
      data: s.escalacoes.data,
      funcaoId: s.escalacoes.funcaoId,
      vaga: s.escalacoes.vaga,
      pessoaId: s.escalacoes.pessoaId,
      funcaoSlug: s.funcoes.slug,
      funcao: s.funcoes.nome,
      emoji: s.funcoes.emoji,
      nome: s.pessoas.apelido,
      nomeCompleto: s.pessoas.nome,
      email: s.pessoas.email,
    })
    .from(s.escalacoes)
    .innerJoin(s.funcoes, eq(s.funcoes.id, s.escalacoes.funcaoId))
    .innerJoin(s.pessoas, eq(s.pessoas.id, s.escalacoes.pessoaId))
    .where(and(gte(s.escalacoes.data, inicio), lte(s.escalacoes.data, fim)))
    .orderBy(asc(s.escalacoes.data), asc(s.funcoes.ordem), asc(s.escalacoes.vaga));
}

export async function pessoasComEmail() {
  return db()
    .select({ nome: s.pessoas.apelido, email: s.pessoas.email })
    .from(s.pessoas)
    .where(and(eq(s.pessoas.ativo, true), isNotNull(s.pessoas.email), ne(s.pessoas.email, "")));
}

/** Coordenadores que mexem na escala (admin e escala). */
export async function coordenadoresDaEscala() {
  return db()
    .select({ nome: s.pessoas.apelido, email: s.coordenadores.emailLogin })
    .from(s.coordenadores)
    .innerJoin(s.pessoas, eq(s.pessoas.id, s.coordenadores.pessoaId))
    .where(and(eq(s.coordenadores.ativo, true), inArray(s.coordenadores.permissao, ["admin", "escala"])));
}

// --- Convites da agenda ------------------------------------------------------

export async function convitesDesde(inicio: DataISO) {
  return db().select().from(s.convitesAgenda).where(gte(s.convitesAgenda.data, inicio));
}

export async function gravarConvite(c: {
  data: DataISO;
  funcaoId: number;
  vaga: number;
  pessoaId: number;
  email: string;
  googleEventId: string;
}): Promise<boolean> {
  const r = await db().insert(s.convitesAgenda).values(c).onConflictDoNothing().returning({ id: s.convitesAgenda.id });
  return r.length > 0;
}

export async function apagarConviteRegistro(id: number) {
  await db().delete(s.convitesAgenda).where(eq(s.convitesAgenda.id, id));
}

// --- Envios (impede e-mail repetido) -------------------------------------------

export async function enviosFeitos(tipos: string[]) {
  const linhas = await db()
    .select({ tipo: s.envios.tipo, referencia: s.envios.referencia, destinatario: s.envios.destinatario })
    .from(s.envios)
    .where(inArray(s.envios.tipo, tipos));
  return new Set(linhas.map((l) => `${l.tipo}|${l.referencia}|${l.destinatario}`));
}

/** Registra o envio. Devolve false se ele já existia. */
export async function registrarEnvio(tipo: string, referencia: string, destinatario: string): Promise<boolean> {
  const r = await db()
    .insert(s.envios)
    .values({ tipo, referencia, destinatario })
    .onConflictDoNothing()
    .returning({ id: s.envios.id });
  return r.length > 0;
}

export async function desfazerEnvio(tipo: string, referencia: string, destinatario: string) {
  await db()
    .delete(s.envios)
    .where(and(eq(s.envios.tipo, tipo), eq(s.envios.referencia, referencia), eq(s.envios.destinatario, destinatario)));
}
