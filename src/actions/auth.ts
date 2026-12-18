"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import { entrar, trocarMinhaSenha } from "@/casos-de-uso/login";
import { exigirPermissao } from "@/lib/auth";
import { SENHA_MINIMA } from "@/lib/senha";
import { encerrarSessao } from "@/lib/session";
import { executar } from "./resultado";

export type EstadoLogin = { erro?: string };

/** Para usar com useActionState no formulário de login. */
export async function entrarAction(_: EstadoLogin, form: FormData): Promise<EstadoLogin> {
  const usuario = String(form.get("usuario") ?? "").slice(0, 60);
  const senha = String(form.get("senha") ?? "").slice(0, 200);
  if (!usuario.trim() || !senha) return { erro: "Preencha usuário e senha." };
  let r;
  try {
    r = await entrar(usuario, senha);
  } catch (e) {
    console.error(e);
    return { erro: "Não foi possível entrar agora. Tente de novo." };
  }
  if (r === "bloqueado") return { erro: "Muitas tentativas erradas. Espere 15 minutos e tente de novo." };
  if (r === "invalido") return { erro: "Usuário ou senha incorretos." };
  redirect("/");
}

export async function trocarMinhaSenhaAction(input: { atual: string; nova: string }) {
  return executar(async () => {
    const u = await exigirPermissao("consulta");
    const { atual, nova } = z
      .object({
        atual: z.string().min(1, "Digite a senha atual"),
        nova: z.string().min(SENHA_MINIMA, `A nova senha precisa ter ${SENHA_MINIMA} caracteres ou mais`).max(200),
      })
      .parse(input);
    if (!(await trocarMinhaSenha(u.id, atual, nova))) throw new ErroDeRegra("A senha atual não confere.");
  });
}

export async function sairAction() {
  await encerrarSessao();
  redirect("/login");
}
