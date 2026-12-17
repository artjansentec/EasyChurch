import "server-only";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import { SemPermissao } from "@/lib/auth";

// Formato único de resposta das Server Actions, fácil de usar nas telas.

export type Resultado<T = undefined> = { ok: true; dados: T } | { ok: false; erro: string };

/** Executa a ação e transforma erros esperados em mensagem amigável. */
export async function executar<T>(fn: () => Promise<T>): Promise<Resultado<T>> {
  try {
    return { ok: true, dados: await fn() };
  } catch (e) {
    if (e instanceof z.ZodError) return { ok: false, erro: e.issues.map((i) => i.message).join("; ") };
    if (e instanceof SemPermissao || e instanceof ErroDeRegra) return { ok: false, erro: e.message };
    console.error(e);
    return { ok: false, erro: "Algo deu errado. Tente de novo." };
  }
}

export const zData = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use AAAA-MM-DD)");
export const zMes = z.string().regex(/^\d{4}-\d{2}$/, "Mês inválido (use AAAA-MM)");
export const zId = z.coerce.number().int().positive();
