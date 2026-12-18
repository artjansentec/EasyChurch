"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { sincronizarEmSegundoPlano } from "@/casos-de-uso/rotina";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import * as repo from "@/db/repos/pessoas";
import { exigirPermissao } from "@/lib/auth";
import { executar, zData, zId } from "./resultado";

// Server Actions de pessoas, preferências e indisponibilidades.

const zPessoa = z.object({
  nome: z.string().trim().min(1, "Informe o nome").max(100),
  apelido: z.string().trim().max(40).optional(),
  telefone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v === "" || (v.length >= 10 && v.length <= 13), "Telefone inválido")
    .optional(),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email("E-mail inválido")]).optional(),
  ativo: z.boolean().optional(),
});

function limpar(d: z.infer<typeof zPessoa>) {
  return {
    nome: d.nome,
    apelido: d.apelido || d.nome.split(" ")[0],
    telefone: d.telefone || null,
    email: d.email || null,
    ativo: d.ativo ?? true,
  };
}

export async function listarPessoasAction(input: { busca?: string } = {}) {
  return executar(async () => {
    await exigirPermissao("consulta");
    const { busca } = z.object({ busca: z.string().trim().max(50).optional() }).parse(input);
    return repo.listarPessoas(busca || undefined);
  });
}

export async function buscarPessoaAction(input: { id: number }) {
  return executar(async () => {
    await exigirPermissao("consulta");
    const { id } = z.object({ id: zId }).parse(input);
    return (await repo.buscarPessoa(id)) ?? null;
  });
}

export async function criarPessoaAction(input: z.input<typeof zPessoa>) {
  return executar(async () => {
    await exigirPermissao("escala");
    const id = await repo.criarPessoa(limpar(zPessoa.parse(input)));
    refresh();
    return { id };
  });
}

export async function atualizarPessoaAction(input: { id: number } & z.input<typeof zPessoa>) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { id, ...resto } = zPessoa.extend({ id: zId }).parse(input);
    await repo.atualizarPessoa(id, limpar(resto));
    after(sincronizarEmSegundoPlano);
    refresh();
  });
}

export async function definirPreferenciaAction(input: {
  pessoaId: number;
  funcaoId: number;
  nivel: "gosta" | "pode" | "nunca";
}) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { pessoaId, funcaoId, nivel } = z
      .object({ pessoaId: zId, funcaoId: zId, nivel: z.enum(["gosta", "pode", "nunca"]) })
      .parse(input);
    await repo.definirPreferencia(pessoaId, funcaoId, nivel);
    refresh();
  });
}

export async function adicionarIndisponibilidadeAction(input: {
  pessoaId: number;
  inicio: string;
  fim?: string;
  motivoInterno?: string;
}) {
  return executar(async () => {
    await exigirPermissao("escala");
    const d = z
      .object({ pessoaId: zId, inicio: zData, fim: zData.optional(), motivoInterno: z.string().max(200).optional() })
      .parse(input);
    const fim = d.fim ?? d.inicio;
    if (fim < d.inicio) throw new ErroDeRegra("A data final é antes da inicial.");
    const id = await repo.adicionarIndisponibilidade(d.pessoaId, d.inicio, fim, d.motivoInterno);
    refresh();
    return { id };
  });
}

export async function removerIndisponibilidadeAction(input: { id: number }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { id } = z.object({ id: zId }).parse(input);
    await repo.removerIndisponibilidade(id);
    refresh();
  });
}
