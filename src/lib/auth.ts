import "server-only";
import { redirect } from "next/navigation";
import { coordenadorPorId } from "@/db/repos/coordenadores";
import type { Permissao } from "@/domain/tipos";
import { lerSessao } from "./session";

// Camada de acesso (DAL): toda página e ação protegida passa por aqui.

const NIVEL: Record<Permissao, number> = { consulta: 0, escala: 1, admin: 2 };

export interface Usuario {
  id: number;
  pessoaId: number;
  nome: string;
  permissao: Permissao;
}

export class SemPermissao extends Error {
  constructor() {
    super("Você não tem permissão para fazer isso.");
  }
}

/** Coordenador logado, ou null. */
export async function usuarioAtual(): Promise<Usuario | null> {
  const sessao = await lerSessao();
  if (!sessao) return null;
  const c = await coordenadorPorId(sessao.coordenadorId);
  if (!c) return null;
  return { id: c.id, pessoaId: c.pessoaId, nome: c.nome, permissao: c.permissao };
}

/** Para páginas: manda para o login se não estiver logado. */
export async function exigirLogin(): Promise<Usuario> {
  const u = await usuarioAtual();
  if (!u) redirect("/login");
  return u;
}

/** Para ações: lança erro se não tiver a permissão mínima. */
export async function exigirPermissao(minima: Permissao): Promise<Usuario> {
  const u = await usuarioAtual();
  if (!u || NIVEL[u.permissao] < NIVEL[minima]) throw new SemPermissao();
  return u;
}

export function temPermissao(u: Usuario, minima: Permissao): boolean {
  return NIVEL[u.permissao] >= NIVEL[minima];
}
