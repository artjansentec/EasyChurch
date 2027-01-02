"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { registrar } from "@/db/repos/atividades";
import { ofertaIgualACeiaDesde, sincronizarPreferenciasDaOferta } from "@/db/repos/ceia-oferta";
import { gravarConfig } from "@/db/repos/config";
import { hojeBrasilia } from "@/domain/datas";
import { CHAVE_CEIA_OFERTA_JUNTAS } from "@/domain/escala/juntas";
import { exigirPermissao } from "@/lib/auth";
import { executar } from "./resultado";

/**
 * "Quem faz a Ceia também faz a Oferta" (padrão: ligado).
 * Ligar: a Oferta copia a preferência da Ceia e, nos próximos domingos, a pessoa e o backup da Ceia.
 * Desligar: cada uma passa a ter preferência e escala próprias (as escalas já feitas não mudam).
 */
export async function salvarCeiaOfertaAction(input: { juntas: boolean }) {
  return executar(async () => {
    const u = await exigirPermissao("admin");
    const { juntas } = z.object({ juntas: z.boolean() }).parse(input);
    await gravarConfig(CHAVE_CEIA_OFERTA_JUNTAS, juntas ? "1" : "0");
    let ajustados = 0;
    if (juntas) {
      await sincronizarPreferenciasDaOferta();
      ajustados = await ofertaIgualACeiaDesde(hojeBrasilia());
    }
    await registrar(
      u,
      "escala",
      juntas
        ? `Juntou Ceia e Oferta (a mesma pessoa faz as duas)${ajustados ? `; ${ajustados} domingo(s) da Oferta ajustados` : ""}`
        : "Separou Ceia e Oferta (podem ser pessoas diferentes)",
    );
    refresh();
    return { ajustados };
  });
}
