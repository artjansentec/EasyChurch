"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import { entrar, entrarPeloLink, recuperarSenha, trocarMinhaSenha } from "@/casos-de-uso/login";
import { registrar, registrarSemRepetir } from "@/db/repos/atividades";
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
  if (r === "bloqueado") {
    await registrarSemRepetir(usuario, "acesso", `Login bloqueado por tentativas erradas (usuário "${usuario}")`);
    return { erro: "Muitas tentativas erradas. Espere 15 minutos e tente de novo." };
  }
  if (r === "invalido") return { erro: "Usuário ou senha incorretos." };
  redirect("/");
}

export type EstadoRecuperar = { erro?: string };

/** Esqueci a senha: usuário + código de recuperação + nova senha (useActionState). */
export async function recuperarSenhaAction(_: EstadoRecuperar, form: FormData): Promise<EstadoRecuperar> {
  const usuario = String(form.get("usuario") ?? "").slice(0, 60);
  const codigo = String(form.get("codigo") ?? "").slice(0, 200);
  const nova = String(form.get("nova") ?? "").slice(0, 200);
  const repetida = String(form.get("repetida") ?? "").slice(0, 200);
  if (!usuario.trim() || !codigo || !nova) return { erro: "Preencha todos os campos." };
  if (nova.length < SENHA_MINIMA) return { erro: `A nova senha precisa ter ${SENHA_MINIMA} caracteres ou mais.` };
  if (nova !== repetida) return { erro: "As duas senhas novas não são iguais." };
  let r;
  try {
    r = await recuperarSenha(usuario, codigo, nova);
  } catch (e) {
    console.error(e);
    return { erro: "Não foi possível agora. Tente de novo." };
  }
  if (r === "indisponivel") return { erro: "A recuperação não está configurada. Peça ao administrador." };
  // Nunca o código nem a senha; o usuário digitado entra como "quem".
  if (r === "bloqueado") {
    await registrarSemRepetir(usuario, "acesso", "Recuperação de senha bloqueada por excesso de tentativas");
    return { erro: "Muitas tentativas erradas. Espere 15 minutos e tente de novo." };
  }
  if (r === "invalido") {
    await registrar(usuario, "acesso", `Tentativa de recuperar a senha com dados errados (usuário "${usuario}")`);
    return { erro: "Usuário ou código de recuperação incorretos." };
  }
  await registrar(usuario, "acesso", "Recuperou a senha com o código de recuperação");
  redirect("/");
}

export type EstadoLink = { erro?: string };

/** Página do link de acesso: senha nova + entrar (useActionState). */
export async function entrarPeloLinkAction(_: EstadoLink, form: FormData): Promise<EstadoLink> {
  const token = String(form.get("token") ?? "").slice(0, 100);
  const nova = String(form.get("nova") ?? "").slice(0, 200);
  const repetida = String(form.get("repetida") ?? "").slice(0, 200);
  if (nova.length < SENHA_MINIMA) return { erro: `A nova senha precisa ter ${SENHA_MINIMA} caracteres ou mais.` };
  if (nova !== repetida) return { erro: "As duas senhas não são iguais." };
  let c;
  try {
    c = await entrarPeloLink(token, nova);
  } catch (e) {
    console.error(e);
    return { erro: "Não foi possível agora. Tente de novo." };
  }
  if (!c) return { erro: "Este link não vale mais. Peça um novo ao administrador." };
  await registrar({ id: c.id, nome: c.nome }, "acesso", "Entrou pelo link de acesso e criou uma senha nova");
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
    await registrar(u, "acesso", "Trocou a própria senha");
  });
}

export async function sairAction() {
  await encerrarSessao();
  redirect("/login");
}
