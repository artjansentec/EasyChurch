import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

// Senhas guardadas só como hash scrypt (com sal aleatório). Nunca a senha em si.
// Sem "server-only" porque o script de carga de pessoas também usa.

const scryptAsync = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;
const TAMANHO = 64;

export const SENHA_MINIMA = 8;

export async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const h = await scryptAsync(senha.normalize("NFKC"), sal, TAMANHO);
  return ["scrypt", sal.toString("base64url"), h.toString("base64url")].join("$");
}

export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  const [tipo, sal, esperado] = hash.split("$");
  if (tipo !== "scrypt" || !sal || !esperado) return false;
  const h = await scryptAsync(senha.normalize("NFKC"), Buffer.from(sal, "base64url"), TAMANHO);
  return timingSafeEqual(h, Buffer.from(esperado, "base64url"));
}

/** Gasta o mesmo tempo de uma conferência, para não revelar se o usuário existe. */
export async function conferirSenhaFalsa(senha: string) {
  await scryptAsync(senha, Buffer.alloc(16), TAMANHO);
}
