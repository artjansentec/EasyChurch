"use server";

import { refresh } from "next/cache";
import { rodarRotina } from "@/casos-de-uso/rotina";
import { coordenadorPorId } from "@/db/repos/coordenadores";
import { IGREJA } from "@/config/igreja";
import { enviadorEmail } from "@/integracoes/email";
import { desconectarContaDaIgreja } from "@/integracoes/google/oauth";
import { exigirPermissao } from "@/lib/auth";
import { executar } from "./resultado";

// Conta Google da igreja e rotina diária (só administradores).

export async function desconectarGoogleAction() {
  return executar(async () => {
    await exigirPermissao("admin");
    await desconectarContaDaIgreja();
    refresh();
  });
}

export async function rodarRotinaAction() {
  return executar(async () => {
    await exigirPermissao("admin");
    const r = await rodarRotina();
    refresh();
    if (r.erro) throw new Error(r.erro);
    return r;
  });
}

/** Manda um e-mail de teste para o próprio administrador. */
export async function emailDeTesteAction() {
  return executar(async () => {
    const u = await exigirPermissao("admin");
    const c = await coordenadorPorId(u.id);
    await (await enviadorEmail()).enviar({
      para: c!.emailLogin,
      assunto: "Teste do EasyChurch",
      texto: `Olá, ${u.nome}!\n\nSe este e-mail chegou, os lembretes da ${IGREJA.nome} estão funcionando. 🙏`,
    });
    return c!.emailLogin;
  });
}
