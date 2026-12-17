import { and, eq, gt, isNull } from "drizzle-orm";
import { db, schema as s } from "../client";

const colunas = {
  id: s.coordenadores.id,
  pessoaId: s.coordenadores.pessoaId,
  nome: s.pessoas.nome,
  emailLogin: s.coordenadores.emailLogin,
  telefoneWhatsapp: s.coordenadores.telefoneWhatsapp,
  permissao: s.coordenadores.permissao,
  ativo: s.coordenadores.ativo,
};

function base() {
  return db()
    .select(colunas)
    .from(s.coordenadores)
    .innerJoin(s.pessoas, eq(s.pessoas.id, s.coordenadores.pessoaId));
}

export async function listarCoordenadores() {
  return base();
}

export async function coordenadorPorId(id: number) {
  const [c] = await base().where(and(eq(s.coordenadores.id, id), eq(s.coordenadores.ativo, true)));
  return c;
}

export async function coordenadorPorEmail(email: string) {
  const [c] = await base().where(
    and(eq(s.coordenadores.emailLogin, email.toLowerCase()), eq(s.coordenadores.ativo, true)),
  );
  return c;
}

/** Usado pelo bot: só números autorizados recebem resposta. */
export async function coordenadorPorTelefone(telefone: string) {
  const [c] = await base().where(
    and(eq(s.coordenadores.telefoneWhatsapp, telefone), eq(s.coordenadores.ativo, true)),
  );
  return c;
}

export async function salvarCoordenador(dados: {
  pessoaId: number;
  emailLogin: string;
  telefoneWhatsapp?: string | null;
  permissao: "admin" | "escala" | "consulta";
}) {
  const valores = { ...dados, emailLogin: dados.emailLogin.toLowerCase(), ativo: true };
  await db()
    .insert(s.coordenadores)
    .values(valores)
    .onConflictDoUpdate({ target: s.coordenadores.pessoaId, set: valores });
}

export async function desativarCoordenador(id: number) {
  await db().update(s.coordenadores).set({ ativo: false }).where(eq(s.coordenadores.id, id));
}

// Tokens do link mágico (só o hash é guardado).

export async function guardarToken(hash: string, email: string, expiraEm: Date) {
  await db().insert(s.loginTokens).values({ hash, email: email.toLowerCase(), expiraEm });
}

/** Consome o token: só funciona uma vez e dentro da validade. */
export async function consumirToken(hash: string): Promise<string | undefined> {
  const [t] = await db()
    .update(s.loginTokens)
    .set({ usadoEm: new Date() })
    .where(and(eq(s.loginTokens.hash, hash), isNull(s.loginTokens.usadoEm), gt(s.loginTokens.expiraEm, new Date())))
    .returning({ email: s.loginTokens.email });
  return t?.email;
}
