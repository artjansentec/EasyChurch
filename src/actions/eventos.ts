"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as repo from "@/db/repos/eventos";
import { exigirPermissao } from "@/lib/auth";
import { TIPOS_EVENTO } from "@/lib/eventos";
import { executar, zData, zId } from "./resultado";

// Eventos da igreja (Agenda). Os horários são de Brasília (-03:00).

const zEvento = z.object({
  titulo: z.string().trim().min(1, "Informe o título").max(120),
  data: zData,
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida (use HH:MM)"),
  local: z.string().trim().max(120).optional(),
  descricao: z.string().trim().max(1000).optional(),
  tipo: z.enum(TIPOS_EVENTO as [string, ...string[]]).default("evento"),
  /** Último dia, para eventos de vários dias. Vazio = um dia só. */
  ate: zData.or(z.literal("")).optional(),
}).refine((d) => !d.ate || d.ate >= d.data, { message: "O último dia é antes do primeiro.", path: ["ate"] });

function paraBanco(d: z.infer<typeof zEvento>) {
  return {
    titulo: d.titulo,
    inicio: new Date(`${d.data}T${d.hora}:00-03:00`),
    local: d.local || null,
    descricao: d.descricao || null,
    tipo: d.tipo,
    ate: d.ate && d.ate > d.data ? d.ate : null,
  };
}

export async function criarEventoAction(input: z.input<typeof zEvento>) {
  return executar(async () => {
    await exigirPermissao("escala");
    const id = await repo.criarEvento(paraBanco(zEvento.parse(input)));
    refresh();
    return { id };
  });
}

export async function atualizarEventoAction(input: { id: number } & z.input<typeof zEvento>) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { id, ...resto } = zEvento.and(z.object({ id: zId })).parse(input);
    await repo.atualizarEvento(id, paraBanco(resto));
    refresh();
  });
}

export async function removerEventoAction(input: { id: number }) {
  return executar(async () => {
    await exigirPermissao("escala");
    const { id } = z.object({ id: zId }).parse(input);
    await repo.removerEvento(id);
    refresh();
  });
}
