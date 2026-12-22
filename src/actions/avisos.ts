"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as repo from "@/db/repos/avisos";
import { registrar } from "@/db/repos/atividades";
import { exigirPermissao } from "@/lib/auth";
import { chaveValida, descreverChave } from "@/lib/avisos";
import { executar } from "./resultado";

// Checklist de avisos: qualquer coordenador marca que mandou na Comunidade; todos veem.
const zChave = z.object({ chave: z.string().refine(chaveValida, "Aviso inválido."), enviado: z.boolean() });

export async function marcarAvisoAction(input: { chave: string; enviado: boolean }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { chave, enviado } = zChave.parse(input);
    if (enviado) await repo.marcarEnviado(chave, u.id, u.nome);
    else await repo.desmarcarEnviado(chave);
    await registrar(u, "avisos", `${enviado ? "Marcou como enviado" : "Desmarcou"} o aviso ${descreverChave(chave)}`);
    refresh();
  });
}
