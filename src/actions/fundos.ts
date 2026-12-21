"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import * as fundos from "@/casos-de-uso/fundos";
import { exigirPermissao } from "@/lib/auth";
import { executar, zId } from "./resultado";

// Server Actions dos fundos de banner.

const zTipo = z.enum(["escala", "evento"]);

export async function gerarFundoIAAction(input: { descricao: string; semente: number; usarEm?: "escala" | "evento" }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { descricao, semente, usarEm } = z
      .object({
        descricao: z.string().trim().min(3, "Descreva o fundo").max(200, "Descrição muito longa"),
        semente: z.number().int().min(0).max(1_000_000),
        usarEm: zTipo.optional(),
      })
      .parse(input);
    const r = await fundos.gerarFundoComIA(descricao, semente);
    if (!r.pronto) return r;
    if (usarEm) await fundos.definirFundo(usarEm, r.id);
    refresh();
    return r;
  });
}

export async function enviarFundoAction(form: FormData) {
  return executar(async () => {
    await exigirPermissao("escala");
    const arquivo = form.get("arquivo");
    if (!(arquivo instanceof File) || arquivo.size === 0) throw new ErroDeRegra("Escolha uma imagem.");
    const { usarEm, origem, descricao } = z
      .object({
        usarEm: zTipo.optional(),
        origem: z.enum(["ia", "envio"]).default("envio"),
        descricao: z.string().trim().max(200).optional(),
      })
      .parse({
        usarEm: form.get("usarEm") || undefined,
        origem: form.get("origem") || undefined,
        descricao: form.get("descricao") || undefined,
      });
    const r = await fundos.enviarFundo(arquivo, origem, descricao);
    if (usarEm) await fundos.definirFundo(usarEm, r.id);
    refresh();
    return r;
  });
}

export async function usarFundoAction(input: { tipo: "escala" | "evento"; id: number | null }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { tipo, id } = z.object({ tipo: zTipo, id: zId.nullable() }).parse(input);
    await fundos.definirFundo(tipo, id);
    refresh();
  });
}

export async function apagarFundoAction(input: { id: number }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { id } = z.object({ id: zId }).parse(input);
    await fundos.apagarFundo(id);
    refresh();
  });
}
