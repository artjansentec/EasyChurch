import { createHash, timingSafeEqual } from "node:crypto";

// Regras do "Esqueci a senha" (/login/recuperar), separadas para teste.

/** Compara em tempo constante (não revela quantas letras do código acertou). */
export function mesmoCodigo(digitado: string, certo: string): boolean {
  const a = createHash("sha256").update(digitado).digest();
  const b = createHash("sha256").update(certo).digest();
  return timingSafeEqual(a, b);
}

/**
 * Só administrador redefine a senha pelo código. Coordenador comum pede ao administrador.
 * Usuário inexistente, não administrador ou código errado dão a mesma resposta.
 */
export function recuperacaoPermitida(
  conta: { permissao: string } | undefined,
  digitado: string,
  certo: string,
): boolean {
  const codigoOk = mesmoCodigo(digitado, certo);
  return codigoOk && conta?.permissao === "admin";
}

/** Código usado: o próprio (CODIGO_RECUPERACAO) ou, sem ele, o ADMIN_SENHA. */
export function codigoDeRecuperacao(env: { CODIGO_RECUPERACAO?: string; ADMIN_SENHA?: string }) {
  return env.CODIGO_RECUPERACAO ?? env.ADMIN_SENHA;
}

/** Código fraco: sem código próprio, ou com menos de 20 caracteres. */
export function codigoFraco(env: { CODIGO_RECUPERACAO?: string }) {
  return !env.CODIGO_RECUPERACAO || env.CODIGO_RECUPERACAO.length < 20;
}
