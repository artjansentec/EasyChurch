"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as escala from "@/casos-de-uso/escala";
import { descreverVaga, nomeDaPessoa, pessoaNaVaga, registrar } from "@/db/repos/atividades";
import { ddmm } from "@/lib/atividades";
import { exigirPermissao } from "@/lib/auth";
import { executar, zData, zId, zMes } from "./resultado";

// Server Actions da escala (os "controllers" do painel).

export async function gerarEscalaAction(input: { inicio: string; fim: string }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { inicio, fim } = z.object({ inicio: zData, fim: zData }).parse(input);
    const r = await escala.gerarPeriodo(inicio, fim);
    await registrar(u, "escala", `Gerou a escala de ${ddmm(inicio)} a ${ddmm(fim)} (${r.datas.length} domingos)`);
    refresh();
    return r;
  });
}

/** Refaz um domingo só. Sem `refazerTravadas`, trocas e edições à mão ficam. */
export async function refazerDomingoAction(input: { data: string; refazerTravadas?: boolean }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { data, refazerTravadas } = z
      .object({ data: zData, refazerTravadas: z.boolean().optional() })
      .parse(input);
    const r = await escala.gerarPeriodo(data, data, Date.now(), refazerTravadas ?? false);
    if (r.datas.length === 0) throw new escala.ErroDeRegra("Esse domingo já passou ou não tem culto.");
    await registrar(u, "escala", `Refez o domingo ${ddmm(data)}${refazerTravadas ? ", inclusive as vagas travadas" : ""}`);
    refresh();
    return r;
  });
}

export async function escalaDoDomingoAction(input: { data?: string } = {}) {
  return executar(async () => {
    await exigirPermissao("consulta");
    const { data } = z.object({ data: zData.optional() }).parse(input);
    return escala.escalaDoDomingo(data);
  });
}

export async function escalaDoMesAction(input: { mes: string }) {
  return executar(async () => {
    await exigirPermissao("consulta");
    const { mes } = z.object({ mes: zMes }).parse(input);
    return escala.escalaDoMes(mes);
  });
}

export async function registrarFaltaAction(input: { escalacaoId: number; escolhidoId?: number }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { escalacaoId, escolhidoId } = z
      .object({ escalacaoId: zId, escolhidoId: zId.optional() })
      .parse(input);
    const vaga = await descreverVaga(escalacaoId);
    const r = await escala.registrarFalta(escalacaoId, u.id, escolhidoId);
    await registrar(u, "escala", `Registrou falta em ${vaga}; entrou ${await pessoaNaVaga(escalacaoId)}`);
    refresh();
    return r;
  });
}

const zVagaAntes = z.object({
  id: zId,
  pessoaId: zId.nullable(),
  backupPessoaId: zId.nullable(),
  origem: z.enum(["auto", "manual", "substituicao"]),
  travada: z.boolean(),
});

/** Desfaz a troca feita pelo aviso da Escala. */
export async function desfazerFaltaAction(input: escala.Desfazer) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const dados = z
      .object({
        escalacaoId: zId,
        mudancas: z
          .array(
            z.object({
              antes: zVagaAntes,
              depois: z.object({ pessoaId: zId.nullable(), backupPessoaId: zId.nullable() }),
            }),
          )
          .min(1)
          .max(30),
      })
      .parse(input);
    await escala.desfazerFalta(dados);
    await registrar(u, "escala", `Desfez a troca em ${await descreverVaga(dados.escalacaoId)}`);
    refresh();
  });
}

export async function editarVagaAction(input: { escalacaoId: number; pessoaId: number | null }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { escalacaoId, pessoaId } = z
      .object({ escalacaoId: zId, pessoaId: zId.nullable() })
      .parse(input);
    const vaga = await descreverVaga(escalacaoId);
    const r = await escala.editarVaga(escalacaoId, pessoaId);
    await registrar(u, "escala", `Trocou ${vaga} por ${await nomeDaPessoa(pessoaId)}`);
    refresh();
    return r;
  });
}

/** Troca só o backup; o titular continua. */
export async function trocarBackupAction(input: { escalacaoId: number; pessoaId: number }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { escalacaoId, pessoaId } = z.object({ escalacaoId: zId, pessoaId: zId }).parse(input);
    await escala.trocarBackup(escalacaoId, pessoaId);
    await registrar(
      u,
      "escala",
      `Trocou o backup de ${await descreverVaga(escalacaoId)} por ${await nomeDaPessoa(pessoaId)}`,
    );
    refresh();
  });
}

export async function escalarVisitanteAction(input: { escalacaoId: number; nome: string }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { escalacaoId, nome } = z
      .object({
        escalacaoId: zId,
        nome: z.string().trim().min(2, "Informe o nome do visitante").max(60, "Nome muito longo"),
      })
      .parse(input);
    const vaga = await descreverVaga(escalacaoId);
    const r = await escala.escalarVisitante(escalacaoId, nome);
    await registrar(u, "escala", `Colocou o visitante ${nome} em ${vaga}`);
    refresh();
    return r;
  });
}

export async function travarVagaAction(input: { escalacaoId: number; travada: boolean }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { escalacaoId, travada } = z.object({ escalacaoId: zId, travada: z.boolean() }).parse(input);
    await escala.travarVaga(escalacaoId, travada);
    await registrar(u, "escala", `${travada ? "Travou" : "Destravou"} ${await descreverVaga(escalacaoId)}`);
    refresh();
  });
}

export async function definirCultoAction(input: { data: string; temCulto: boolean; observacao?: string }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { data, temCulto, observacao } = z
      .object({ data: zData, temCulto: z.boolean(), observacao: z.string().max(200).optional() })
      .parse(input);
    await escala.definirCulto(data, temCulto, observacao);
    await registrar(u, "escala", temCulto ? `Marcou culto no domingo ${ddmm(data)}` : `Marcou o domingo ${ddmm(data)} sem culto`);
    refresh();
  });
}
