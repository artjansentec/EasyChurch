"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import * as repo from "@/db/repos/coordenadores";
import { exigirPermissao } from "@/lib/auth";
import { gerarHash, SENHA_MINIMA } from "@/lib/senha";
import { executar, zId } from "./resultado";

export async function listarCoordenadoresAction() {
  return executar(async () => {
    await exigirPermissao("admin");
    return repo.listarCoordenadores();
  });
}

export async function salvarCoordenadorAction(input: {
  pessoaId: number;
  usuario: string;
  senha?: string;
  telefoneWhatsapp?: string;
  permissao: "admin" | "escala" | "consulta";
}) {
  return executar(async () => {
    await exigirPermissao("admin");
    const d = z
      .object({
        pessoaId: zId,
        usuario: z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^[a-z0-9._-]{3,30}$/, "Usuário: 3 a 30 letras sem acento, números, ponto ou traço"),
        senha: z
          .string()
          .max(200)
          .refine((v) => v === "" || v.length >= SENHA_MINIMA, `A senha precisa ter ${SENHA_MINIMA} caracteres ou mais`)
          .optional(),
        telefoneWhatsapp: z
          .string()
          .transform((v) => v.replace(/\D/g, ""))
          .refine((v) => v === "" || (v.length >= 12 && v.length <= 13), "Use DDI + DDD + número")
          .optional(),
        permissao: z.enum(["admin", "escala", "consulta"]),
      })
      .parse(input);
    const existe = await repo.coordenadorDaPessoa(d.pessoaId);
    if (!existe && !d.senha) throw new ErroDeRegra("Defina uma senha para o novo coordenador.");
    try {
      await repo.salvarCoordenador({
        pessoaId: d.pessoaId,
        usuario: d.usuario,
        senhaHash: d.senha ? await gerarHash(d.senha) : undefined,
        telefoneWhatsapp: d.telefoneWhatsapp || null,
        permissao: d.permissao,
      });
    } catch (e) {
      if (String((e as Error).message + (e as { cause?: Error }).cause?.message).includes("usuario")) {
        throw new ErroDeRegra("Esse usuário já está em uso.");
      }
      throw e;
    }
    refresh();
  });
}

export async function desativarCoordenadorAction(input: { id: number }) {
  return executar(async () => {
    const u = await exigirPermissao("admin");
    const { id } = z.object({ id: zId }).parse(input);
    if (id === u.id) throw new ErroDeRegra("Você não pode desativar a si mesmo.");
    await repo.desativarCoordenador(id);
    refresh();
  });
}
