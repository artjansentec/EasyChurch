"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import * as repo from "@/db/repos/coordenadores";
import { exigirPermissao } from "@/lib/auth";
import { executar, zId } from "./resultado";

export async function listarCoordenadoresAction() {
  return executar(async () => {
    await exigirPermissao("admin");
    return repo.listarCoordenadores();
  });
}

export async function salvarCoordenadorAction(input: {
  pessoaId: number;
  emailLogin: string;
  telefoneWhatsapp?: string;
  permissao: "admin" | "escala" | "consulta";
}) {
  return executar(async () => {
    await exigirPermissao("admin");
    const d = z
      .object({
        pessoaId: zId,
        emailLogin: z.string().trim().toLowerCase().email("E-mail inválido"),
        telefoneWhatsapp: z
          .string()
          .transform((v) => v.replace(/\D/g, ""))
          .refine((v) => v === "" || (v.length >= 12 && v.length <= 13), "Use DDI + DDD + número")
          .optional(),
        permissao: z.enum(["admin", "escala", "consulta"]),
      })
      .parse(input);
    await repo.salvarCoordenador({ ...d, telefoneWhatsapp: d.telefoneWhatsapp || null });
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
