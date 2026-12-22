"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import * as repo from "@/db/repos/eventos";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import { diasEntre, somarDias } from "@/domain/datas";
import { registrar } from "@/db/repos/atividades";
import { ddmm } from "@/lib/atividades";
import { exigirPermissao } from "@/lib/auth";
import { TIPOS_EVENTO } from "@/lib/eventos";
import { datasDaRepeticao, REPETICOES } from "@/lib/repeticao";
import { executar, zData, zId } from "./resultado";

// Eventos da igreja (Agenda). Os horários são de Brasília (-03:00).

const zCampos = z.object({
  titulo: z.string().trim().min(1, "Informe o título").max(120),
  data: zData,
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Hora inválida (use HH:MM)"),
  local: z.string().trim().max(120).optional(),
  descricao: z.string().trim().max(1000).optional(),
  tipo: z.enum(TIPOS_EVENTO as [string, ...string[]]).default("evento"),
  /** Último dia, para eventos de vários dias. Vazio = um dia só. */
  ate: zData.or(z.literal("")).optional(),
});
const okAte = (d: { data: string; ate?: string }) => !d.ate || d.ate >= d.data;
const msgAte = { message: "O último dia é antes do primeiro.", path: ["ate"] };

const zNovo = zCampos
  .extend({
    /** "" = não repete. */
    repetir: z.enum(["", ...REPETICOES]).default(""),
    /** Até quando repete ("" = por um ano). */
    repetirAte: zData.or(z.literal("")).optional(),
  })
  .refine(okAte, msgAte)
  .refine((d) => !d.repetir || !d.repetirAte || d.repetirAte >= d.data, {
    message: "A repetição termina antes do primeiro dia.",
    path: ["repetirAte"],
  });

/** Só este evento, ou este e os próximos da série. */
const zEscopo = z.enum(["este", "proximos"]).default("este");

const inicioEm = (data: string, hora: string) => new Date(`${data}T${hora}:00-03:00`);

function paraBanco(d: z.infer<typeof zCampos>) {
  return {
    titulo: d.titulo,
    inicio: inicioEm(d.data, d.hora),
    local: d.local || null,
    descricao: d.descricao || null,
    tipo: d.tipo,
    ate: d.ate && d.ate > d.data ? d.ate : null,
  };
}

/** Data (Brasília) de um evento salvo. */
const dataBR = (inicio: Date) => new Date(inicio.getTime() - 3 * 3_600_000).toISOString().slice(0, 10);

export async function criarEventoAction(input: z.input<typeof zNovo>) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const d = zNovo.parse(input);
    const base = paraBanco(d);
    if (!d.repetir) {
      const id = await repo.criarEvento(base);
      await registrar(u, "agenda", `Criou o evento "${d.titulo}" em ${ddmm(d.data)}`);
      refresh();
      return { id, quantos: 1 };
    }
    // Cada repetição é um evento; os de vários dias mantêm a mesma duração.
    const duracao = base.ate ? diasEntre(d.data, base.ate) : 0;
    const serieId = randomUUID();
    const ids = await repo.criarEventos(
      datasDaRepeticao(d.data, d.repetir, d.repetirAte || null).map((dia) => ({
        ...base,
        inicio: inicioEm(dia, d.hora),
        ate: duracao ? somarDias(dia, duracao) : null,
        serieId,
        repeticao: d.repetir,
      })),
    );
    await registrar(u, "agenda", `Criou o evento "${d.titulo}" repetido (${ids.length} datas a partir de ${ddmm(d.data)})`);
    refresh();
    return { id: ids[0], quantos: ids.length };
  });
}

export async function atualizarEventoAction(input: { id: number; escopo?: "este" | "proximos" } & z.input<typeof zCampos>) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { id, escopo, ...resto } = zCampos.refine(okAte, msgAte).and(z.object({ id: zId, escopo: zEscopo })).parse(input);
    const atual = await repo.buscarEvento(id);
    if (!atual) throw new ErroDeRegra("Evento não encontrado.");
    const novo = paraBanco(resto);
    if (escopo === "este" || !atual.serieId) {
      await repo.atualizarEvento(id, novo);
    } else {
      // Este e os próximos: mesmos dados e hora; se a data mudou, todos andam a mesma quantidade de dias.
      const deslocamento = diasEntre(dataBR(atual.inicio), resto.data);
      const duracao = novo.ate ? diasEntre(resto.data, novo.ate) : 0;
      for (const e of await repo.eventosDaSerie(atual.serieId, atual.inicio)) {
        const dia = somarDias(dataBR(e.inicio), deslocamento);
        await repo.atualizarEvento(e.id, {
          ...novo,
          inicio: inicioEm(dia, resto.hora),
          ate: duracao ? somarDias(dia, duracao) : null,
        });
      }
    }
    const serie = escopo === "proximos" && atual.serieId ? " e as próximas datas" : "";
    await registrar(u, "agenda", `Editou o evento "${resto.titulo}" de ${ddmm(dataBR(atual.inicio))}${serie}`);
    refresh();
  });
}

export async function removerEventoAction(input: { id: number; escopo?: "este" | "proximos" }) {
  return executar(async () => {
    const u = await exigirPermissao("escala");
    const { id, escopo } = z.object({ id: zId, escopo: zEscopo }).parse(input);
    const atual = await repo.buscarEvento(id);
    if (atual) {
      const serie = escopo === "proximos" && atual.serieId ? " e as próximas datas" : "";
      await registrar(u, "agenda", `Apagou o evento "${atual.titulo}" de ${ddmm(dataBR(atual.inicio))}${serie}`);
    }
    if (escopo === "proximos" && atual?.serieId) await repo.removerDaSerie(atual.serieId, atual.inicio);
    else await repo.removerEvento(id);
    refresh();
  });
}
