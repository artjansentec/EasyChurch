"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import * as escala from "@/casos-de-uso/escala";
import { avisarSubstituto, sincronizarEmSegundoPlano } from "@/casos-de-uso/rotina";
import { buscarPessoa } from "@/db/repos/pessoas";
import { exigirPermissao } from "@/lib/auth";
import { executar, zData, zId, zMes } from "./resultado";

// Server Actions da escala (os "controllers" do painel).

export async function gerarEscalaAction(input: { inicio: string; fim: string }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { inicio, fim } = z.object({ inicio: zData, fim: zData }).parse(input);
    const r = await escala.gerarPeriodo(inicio, fim);
    after(sincronizarEmSegundoPlano);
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
    const r = await escala.registrarFalta(escalacaoId, u.id, escolhidoId);
    after(async () => {
      if (r.entrou) {
        const p = await buscarPessoa(r.entrou.id);
        if (p) {
          await avisarSubstituto({
            escalacaoId,
            pessoa: { id: p.id, nome: r.entrou.nome, email: p.email },
            funcao: r.funcao,
            data: r.data,
            eraBackupPrevisto: r.eraBackupPrevisto,
          });
        }
      }
      await sincronizarEmSegundoPlano();
    });
    refresh();
    return r;
  });
}

export async function editarVagaAction(input: { escalacaoId: number; pessoaId: number | null }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { escalacaoId, pessoaId } = z
      .object({ escalacaoId: zId, pessoaId: zId.nullable() })
      .parse(input);
    const r = await escala.editarVaga(escalacaoId, pessoaId);
    after(sincronizarEmSegundoPlano);
    refresh();
    return r;
  });
}

export async function travarVagaAction(input: { escalacaoId: number; travada: boolean }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { escalacaoId, travada } = z.object({ escalacaoId: zId, travada: z.boolean() }).parse(input);
    await escala.travarVaga(escalacaoId, travada);
    refresh();
  });
}

export async function definirCultoAction(input: { data: string; temCulto: boolean; observacao?: string }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { data, temCulto, observacao } = z
      .object({ data: zData, temCulto: z.boolean(), observacao: z.string().max(200).optional() })
      .parse(input);
    await escala.definirCulto(data, temCulto, observacao);
    after(sincronizarEmSegundoPlano);
    refresh();
  });
}
