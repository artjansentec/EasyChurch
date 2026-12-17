"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { pedirLink } from "@/casos-de-uso/login";
import { encerrarSessao } from "@/lib/session";

export type EstadoLogin = { enviado: boolean; erro?: string };

/** Para usar com useActionState no formulário de login. */
export async function pedirLinkAction(_: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const r = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!r.success) return { enviado: false, erro: "Digite um e-mail válido." };
  try {
    await pedirLink(r.data);
  } catch (e) {
    console.error(e);
    return { enviado: false, erro: "Não foi possível enviar o link agora." };
  }
  // Mesma resposta exista ou não o coordenador.
  return { enviado: true };
}

export async function sairAction() {
  await encerrarSessao();
  redirect("/login");
}
