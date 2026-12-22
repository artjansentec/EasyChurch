"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import * as fundos from "@/casos-de-uso/fundos";
import { registrar } from "@/db/repos/atividades";
import { exigirPermissao } from "@/lib/auth";
import { descricaoRecusada, type FinalidadeFundo, MAX_DESCRICAO, OCASIOES } from "@/lib/fundo-ia";
import { executar, zId } from "./resultado";

// Server Actions dos fundos de banner.

const zTipo = z.enum(["escala", "evento"]);
const zOcasiao = z.enum(Object.keys(OCASIOES) as [FinalidadeFundo, ...FinalidadeFundo[]]);

/** Gera e guarda o fundo, mas não usa: o coordenador aprova na prévia antes de ir para o banner. */
export async function gerarFundoIAAction(input: {
  descricao: string;
  semente: number;
  finalidade: FinalidadeFundo;
}) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { descricao, semente, finalidade } = z
      .object({
        descricao: z
          .string()
          .trim()
          .min(3, "Descreva o fundo")
          .max(MAX_DESCRICAO, `Descrição muito longa (até ${MAX_DESCRICAO} letras)`)
          .refine((d) => descricaoRecusada(d) === null, "Fora do escopo da igreja: use paisagem, símbolos cristãos ou bonequinhos."),
        semente: z.number().int().min(0).max(1_000_000),
        finalidade: zOcasiao,
      })
      .parse(input);
    const r = await fundos.gerarFundoComIA(descricao, semente, finalidade);
    if (!r.pronto) return r;
    await registrar(u, "fundos", `Gerou um fundo com IA (${finalidade})`);
    refresh();
    return r;
  });
}

export async function enviarFundoAction(form: FormData) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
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
    await registrar(u, "fundos", `Enviou um fundo${usarEm ? ` e usou ${usarEm === "escala" ? "na escala de domingo" : "nos eventos"}` : ""}`);
    refresh();
    return r;
  });
}

export async function usarFundoAction(input: { tipo: "escala" | "evento"; id: number | null }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { tipo, id } = z.object({ tipo: zTipo, id: zId.nullable() }).parse(input);
    await fundos.definirFundo(tipo, id);
    const onde = tipo === "escala" ? "da escala de domingo" : "padrão dos eventos";
    await registrar(u, "fundos", id === null ? `Tirou o fundo ${onde}` : `Aprovou o fundo ${id} como fundo ${onde}`);
    refresh();
  });
}

/** Fundo próprio de um evento (id null = volta ao padrão dos eventos). */
export async function usarFundoNoEventoAction(input: { eventoId: number; id: number | null }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { eventoId, id } = z.object({ eventoId: zId, id: zId.nullable() }).parse(input);
    await fundos.definirFundoDoEvento(eventoId, id);
    await registrar(u, "fundos", id === null ? `Voltou o evento ${eventoId} ao fundo padrão` : `Aprovou o fundo ${id} para o evento ${eventoId}`);
    refresh();
  });
}

export async function apagarFundoAction(input: { id: number }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { id } = z.object({ id: zId }).parse(input);
    await fundos.apagarFundo(id);
    await registrar(u, "fundos", `Apagou o fundo ${id}`);
    refresh();
  });
}
