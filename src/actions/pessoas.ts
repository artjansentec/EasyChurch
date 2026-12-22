"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { ErroDeRegra, vagasDaPessoaNoPeriodo } from "@/casos-de-uso/escala";
import * as repo from "@/db/repos/pessoas";
import { aniversarioValido } from "@/lib/aniversarios";
import { nomeDaPessoa, registrar } from "@/db/repos/atividades";
import { ddmm } from "@/lib/atividades";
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
  /** "MM-DD" ou "" (sem aniversário). */
  aniversario: z.union([z.literal(""), z.string().refine(aniversarioValido, "Data de aniversário inválida")]).optional(),
});

function limpar(d: z.infer<typeof zPessoa>) {
  return {
    nome: d.nome,
    apelido: d.apelido || d.nome.split(" ")[0],
    telefone: d.telefone || null,
    email: d.email || null,
    ativo: d.ativo ?? true,
    aniversario: d.aniversario || null,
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

const zNivel = z.enum(["gosta", "pode", "nunca"]);

export async function criarPessoaAction(
  input: z.input<typeof zPessoa> & { preferencias?: { funcaoId: number; nivel: "gosta" | "pode" | "nunca" }[] },
) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { preferencias, ...dados } = zPessoa
      .extend({ preferencias: z.array(z.object({ funcaoId: zId, nivel: zNivel })).max(50).optional() })
      .parse(input);
    const id = await repo.criarPessoa(limpar(dados));
    for (const p of preferencias ?? []) {
      if (p.nivel !== "nunca") await repo.definirPreferencia(id, p.funcaoId, p.nivel);
    }
    await registrar(u, "pessoas", `Cadastrou ${dados.nome}`);
    refresh();
    return { id };
  });
}

export async function atualizarPessoaAction(input: { id: number } & z.input<typeof zPessoa>) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { id, ...resto } = zPessoa.extend({ id: zId }).parse(input);
    await repo.atualizarPessoa(id, limpar(resto));
    await registrar(u, "pessoas", `Editou o cadastro de ${resto.nome}${resto.ativo === false ? " (inativa)" : ""}`);
    refresh();
  });
}

/** Mais de uma função quando elas andam juntas (Ceia e Oferta). */
export async function definirPreferenciaAction(input: {
  pessoaId: number;
  funcaoIds: number[];
  nivel: "gosta" | "pode" | "nunca";
}) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { pessoaId, funcaoIds, nivel } = z
      .object({ pessoaId: zId, funcaoIds: z.array(zId).min(1).max(5), nivel: zNivel })
      .parse(input);
    for (const funcaoId of funcaoIds) await repo.definirPreferencia(pessoaId, funcaoId, nivel);
    await registrar(u, "pessoas", `Mudou uma preferência de ${await nomeDaPessoa(pessoaId)} para "${nivel}"`);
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
    const u = await exigirPermissao("escala");
    const d = z
      .object({ pessoaId: zId, inicio: zData, fim: zData.optional(), motivoInterno: z.string().max(200).optional() })
      .parse(input);
    const fim = d.fim ?? d.inicio;
    if (fim < d.inicio) throw new ErroDeRegra("A data final é antes da inicial.");
    const id = await repo.adicionarIndisponibilidade(d.pessoaId, d.inicio, fim, d.motivoInterno);
    // O motivo nunca entra no registro.
    const periodo = fim === d.inicio ? ddmm(d.inicio) : `${ddmm(d.inicio)} a ${ddmm(fim)}`;
    await registrar(u, "pessoas", `Marcou ${await nomeDaPessoa(d.pessoaId)} indisponível em ${periodo}`);
    // Já estava escalado nesses dias? Devolve as vagas para a tela oferecer a troca.
    const conflitos = await vagasDaPessoaNoPeriodo(d.pessoaId, d.inicio, fim);
    refresh();
    return { id, conflitos };
  });
}

export async function removerIndisponibilidadeAction(input: { id: number }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { id } = z.object({ id: zId }).parse(input);
    await repo.removerIndisponibilidade(id);
    await registrar(u, "pessoas", "Removeu uma data indisponível");
    refresh();
  });
}
