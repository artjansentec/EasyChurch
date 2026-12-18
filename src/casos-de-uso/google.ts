import "server-only";
import { coordenadorPorEmail, salvarCoordenador } from "@/db/repos/coordenadores";
import { criarPessoa } from "@/db/repos/pessoas";
import { ESCOPOS_IGREJA, perfil, salvarContaDaIgreja, trocarCodigo } from "@/integracoes/google/oauth";
import { usuarioAtual } from "@/lib/auth";
import { env } from "@/lib/env";
import { criarSessao } from "@/lib/session";

// Retorno do Google (OAuth): login de coordenador ou conexão da conta da igreja.

export type ErroRetorno = "google" | "nao-coordenador" | "permissoes" | "sem-refresh" | "so-admin";

/** Login com Google. O ADMIN_EMAIL vira administrador no primeiro acesso. */
export async function entrarComGoogle(codigo: string, origem: string): Promise<ErroRetorno | null> {
  const t = await trocarCodigo(codigo, origem);
  const { email, nome } = await perfil(t.access_token);
  let coord = await coordenadorPorEmail(email);
  if (!coord && env().ADMIN_EMAIL?.toLowerCase() === email) {
    const pessoaId = await criarPessoa({ nome, apelido: nome.split(" ")[0], email });
    await salvarCoordenador({ pessoaId, emailLogin: email, permissao: "admin" });
    coord = await coordenadorPorEmail(email);
  }
  if (!coord) return "nao-coordenador";
  await criarSessao(coord.id);
  return null;
}

/** Liga a conta Google da igreja (agenda + Gmail). Só administradores. */
export async function conectarContaDaIgreja(codigo: string, origem: string): Promise<ErroRetorno | null> {
  const u = await usuarioAtual();
  if (u?.permissao !== "admin") return "so-admin";
  const t = await trocarCodigo(codigo, origem);
  const concedidos = t.scope.split(" ");
  if (!ESCOPOS_IGREJA.every((e) => concedidos.includes(e))) return "permissoes";
  if (!t.refresh_token) return "sem-refresh";
  const { email } = await perfil(t.access_token);
  await salvarContaDaIgreja(email, t.refresh_token);
  return null;
}
