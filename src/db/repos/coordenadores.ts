import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "../client";

const colunas = {
  id: s.coordenadores.id,
  pessoaId: s.coordenadores.pessoaId,
  nome: s.pessoas.nome,
  usuario: s.coordenadores.usuario,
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

/** Para o login: inclui o hash da senha e o bloqueio. */
export async function coordenadorParaLogin(usuario: string) {
  const [c] = await db()
    .select({
      id: s.coordenadores.id,
      senhaHash: s.coordenadores.senhaHash,
      permissao: s.coordenadores.permissao,
      tentativas: s.coordenadores.tentativas,
      bloqueadoAte: s.coordenadores.bloqueadoAte,
    })
    .from(s.coordenadores)
    .where(and(eq(s.coordenadores.usuario, usuario), eq(s.coordenadores.ativo, true)));
  return c;
}

export async function senhaDoCoordenador(id: number) {
  const [c] = await db()
    .select({ senhaHash: s.coordenadores.senhaHash })
    .from(s.coordenadores)
    .where(eq(s.coordenadores.id, id));
  return c?.senhaHash;
}

/** Erro conta tentativa; ao chegar no máximo, bloqueia por alguns minutos. Acerto zera. */
export async function registrarTentativa(id: number, ok: boolean, maximo: number, bloqueioMin: number) {
  const t = s.coordenadores.tentativas;
  await db()
    .update(s.coordenadores)
    .set(
      ok
        ? { tentativas: 0, bloqueadoAte: null }
        : {
            tentativas: sql`case when ${t} + 1 >= ${maximo} then 0 else ${t} + 1 end`,
            bloqueadoAte: sql`case when ${t} + 1 >= ${maximo} then now() + make_interval(mins => ${bloqueioMin}) else ${s.coordenadores.bloqueadoAte} end`,
          },
    )
    .where(eq(s.coordenadores.id, id));
}

export async function existeAdminAtivo() {
  const [c] = await db()
    .select({ id: s.coordenadores.id })
    .from(s.coordenadores)
    .where(and(eq(s.coordenadores.ativo, true), eq(s.coordenadores.permissao, "admin")))
    .limit(1);
  return Boolean(c);
}

export async function coordenadorDaPessoa(pessoaId: number) {
  const [c] = await db()
    .select({ id: s.coordenadores.id })
    .from(s.coordenadores)
    .where(eq(s.coordenadores.pessoaId, pessoaId));
  return c;
}

/** Usado pelo bot: só números autorizados recebem resposta. `telefones`: formas do mesmo número. */
export async function coordenadorPorTelefone(telefones: string[]) {
  if (telefones.length === 0) return undefined;
  const [c] = await base().where(
    and(inArray(s.coordenadores.telefoneWhatsapp, telefones), eq(s.coordenadores.ativo, true)),
  );
  return c;
}

/** Cria ou altera. Sem senhaHash, mantém a senha atual (só vale para quem já existe). */
export async function salvarCoordenador(dados: {
  pessoaId: number;
  usuario: string;
  senhaHash?: string;
  telefoneWhatsapp?: string | null;
  permissao: "admin" | "escala" | "consulta";
}) {
  const { senhaHash, ...resto } = dados;
  const valores = { ...resto, usuario: dados.usuario.toLowerCase(), ativo: true };
  if (senhaHash) {
    const comSenha = { ...valores, senhaHash, tentativas: 0, bloqueadoAte: null };
    await db()
      .insert(s.coordenadores)
      .values(comSenha)
      .onConflictDoUpdate({ target: s.coordenadores.pessoaId, set: comSenha });
  } else {
    await db().update(s.coordenadores).set(valores).where(eq(s.coordenadores.pessoaId, dados.pessoaId));
  }
}

export async function trocarSenha(id: number, senhaHash: string) {
  await db()
    .update(s.coordenadores)
    .set({ senhaHash, tentativas: 0, bloqueadoAte: null })
    .where(eq(s.coordenadores.id, id));
}

export async function desativarCoordenador(id: number) {
  await db().update(s.coordenadores).set({ ativo: false }).where(eq(s.coordenadores.id, id));
}
