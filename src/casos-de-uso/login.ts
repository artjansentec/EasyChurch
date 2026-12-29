import "server-only";
import { gravarConfig, lerConfig } from "@/db/repos/config";
import * as repo from "@/db/repos/coordenadores";
import * as links from "@/db/repos/links-acesso";
import { criarPessoa } from "@/db/repos/pessoas";
import { env } from "@/lib/env";
import { hashDoToken, tokenComFormatoValido } from "@/lib/link-acesso";
import { codigoDeRecuperacao, recuperacaoPermitida } from "@/lib/recuperacao";
import { conferirSenha, conferirSenhaFalsa, gerarHash } from "@/lib/senha";
import { criarSessao } from "@/lib/session";

const MAX_TENTATIVAS = 5;
const BLOQUEIO_MIN = 15;

export type ResultadoLogin = "ok" | "invalido" | "bloqueado";

/**
 * Login com usuário e senha.
 * Primeiro acesso: enquanto não existir nenhum administrador, ADMIN_USUARIO + ADMIN_SENHA
 * (variáveis da Vercel) criam o primeiro administrador. Depois disso elas não valem mais.
 */
export async function entrar(usuarioDigitado: string, senha: string): Promise<ResultadoLogin> {
  const usuario = usuarioDigitado.trim().toLowerCase();
  const c = await repo.coordenadorParaLogin(usuario);

  if (!c) {
    const { ADMIN_USUARIO, ADMIN_SENHA } = env();
    const ehAdminInicial =
      ADMIN_USUARIO && ADMIN_SENHA && usuario === ADMIN_USUARIO.toLowerCase() && senha === ADMIN_SENHA;
    if (ehAdminInicial && !(await repo.existeAdminAtivo())) {
      const pessoaId = await criarPessoa({ nome: ADMIN_USUARIO, apelido: ADMIN_USUARIO });
      await repo.salvarCoordenador({ pessoaId, usuario, senhaHash: await gerarHash(senha), permissao: "admin" });
      const novo = await repo.coordenadorParaLogin(usuario);
      await criarSessao(novo!.id);
      return "ok";
    }
    await conferirSenhaFalsa(senha);
    return "invalido";
  }

  if (c.bloqueadoAte && c.bloqueadoAte > new Date()) return "bloqueado";
  const ok = await conferirSenha(senha, c.senhaHash);
  await repo.registrarTentativa(c.id, ok, MAX_TENTATIVAS, BLOQUEIO_MIN);
  if (!ok) return c.tentativas + 1 >= MAX_TENTATIVAS ? "bloqueado" : "invalido";
  await criarSessao(c.id);
  return "ok";
}

export async function trocarMinhaSenha(coordenadorId: number, atual: string, nova: string): Promise<boolean> {
  const hash = await repo.senhaDoCoordenador(coordenadorId);
  if (!hash || !(await conferirSenha(atual, hash))) return false;
  await repo.trocarSenha(coordenadorId, await gerarHash(nova));
  return true;
}

// ——— Esqueci a senha ———

const CHAVE_LIMITE = "recuperacao_tentativas";
const MAX_RECUPERACAO = 5;
const JANELA_RECUPERACAO_MS = 15 * 60_000;

export type ResultadoRecuperacao = "ok" | "invalido" | "bloqueado" | "indisponivel";

/**
 * Redefine a senha de um coordenador com o código de recuperação (CODIGO_RECUPERACAO,
 * ou ADMIN_SENHA se não houver), que fica só nas variáveis da Vercel. Só contas de administrador.
 * Limite: 5 tentativas erradas a cada 15 minutos (para o site todo). Deu certo: já entra.
 */
export async function recuperarSenha(usuarioDigitado: string, codigo: string, nova: string): Promise<ResultadoRecuperacao> {
  const certo = codigoDeRecuperacao(env());
  if (!certo) return "indisponivel";

  const [n, desde] = ((await lerConfig(CHAVE_LIMITE)) ?? "0|0").split("|").map(Number);
  const agora = Date.now();
  const dentroDaJanela = agora - desde < JANELA_RECUPERACAO_MS;
  if (dentroDaJanela && n >= MAX_RECUPERACAO) return "bloqueado";

  const c = await repo.coordenadorParaLogin(usuarioDigitado.trim().toLowerCase());
  if (!c || !recuperacaoPermitida(c, codigo, certo)) {
    await gravarConfig(CHAVE_LIMITE, dentroDaJanela ? `${n + 1}|${desde}` : `1|${agora}`);
    if (!c) await conferirSenhaFalsa(nova); // mesmo tempo de resposta com ou sem usuário
    return "invalido";
  }

  await repo.trocarSenha(c.id, await gerarHash(nova)); // também tira o bloqueio do login
  await gravarConfig(CHAVE_LIMITE, "0|0");
  await criarSessao(c.id);
  return "ok";
}

// ——— Link de acesso (gerado pelo administrador) ———

/** Para a página do link: de quem é, se ainda vale. */
export async function donoDoLink(token: string) {
  if (!tokenComFormatoValido(token)) return undefined;
  return links.linkValido(hashDoToken(token));
}

/**
 * Quem recebeu o link define a senha nova e já entra. O link é gasto na hora (uma vez só).
 * Também tira o bloqueio por tentativas erradas.
 */
export async function entrarPeloLink(token: string, nova: string) {
  if (!tokenComFormatoValido(token)) return undefined;
  const coordenadorId = await links.usarLink(hashDoToken(token));
  if (!coordenadorId) return undefined;
  const c = await repo.coordenadorPorId(coordenadorId); // só ativos
  if (!c) return undefined;
  await repo.trocarSenha(c.id, await gerarHash(nova));
  await criarSessao(c.id);
  return c;
}
