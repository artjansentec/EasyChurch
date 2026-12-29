"use server";

import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { ErroDeRegra } from "@/casos-de-uso/escala";
import * as repo from "@/db/repos/coordenadores";
import { nomeDaPessoa, registrar } from "@/db/repos/atividades";
import { exigirPermissao } from "@/lib/auth";
import { gerarHash, SENHA_MINIMA } from "@/lib/senha";
import { criarLinkAcesso } from "@/db/repos/links-acesso";
import { env } from "@/lib/env";
import { gerarToken, hashDoToken, mensagemDoLink, VALIDADE_HORAS } from "@/lib/link-acesso";
import { executar, zId } from "./resultado";

export async function listarCoordenadoresAction() {
  return executar(async () => {
    await exigirPermissao("admin");
    return repo.listarCoordenadores();
  });
}

export async function salvarCoordenadorAction(input: {
  pessoaId: number;
  usuario: string;
  senha?: string;
  telefoneWhatsapp?: string;
  permissao: "admin" | "escala" | "consulta";
}) {
  return executar(async () => {
    const u = await exigirPermissao("admin");
    const d = z
      .object({
        pessoaId: zId,
        usuario: z
          .string()
          .trim()
          .toLowerCase()
          .regex(/^[a-z0-9._-]{3,30}$/, "Usuário: 3 a 30 letras sem acento, números, ponto ou traço"),
        senha: z
          .string()
          .max(200)
          .refine((v) => v === "" || v.length >= SENHA_MINIMA, `A senha precisa ter ${SENHA_MINIMA} caracteres ou mais`)
          .optional(),
        telefoneWhatsapp: z
          .string()
          .transform((v) => v.replace(/\D/g, ""))
          .refine((v) => v === "" || (v.length >= 12 && v.length <= 13), "Use DDI + DDD + número")
          .optional(),
        permissao: z.enum(["admin", "escala", "consulta"]),
      })
      .parse(input);
    const existe = await repo.coordenadorDaPessoa(d.pessoaId);
    if (!existe && !d.senha) throw new ErroDeRegra("Defina uma senha para o novo coordenador.");
    try {
      await repo.salvarCoordenador({
        pessoaId: d.pessoaId,
        usuario: d.usuario,
        senhaHash: d.senha ? await gerarHash(d.senha) : undefined,
        telefoneWhatsapp: d.telefoneWhatsapp || null,
        permissao: d.permissao,
      });
    } catch (e) {
      if (String((e as Error).message + (e as { cause?: Error }).cause?.message).includes("usuario")) {
        throw new ErroDeRegra("Esse usuário já está em uso.");
      }
      throw e;
    }
    // Nunca a senha: só que ela foi definida.
    const quem = await nomeDaPessoa(d.pessoaId);
    await registrar(
      u,
      "acesso",
      `${existe ? "Alterou" : "Criou"} o acesso de ${quem} (@${d.usuario}, ${d.permissao})${existe && d.senha ? " e definiu nova senha" : ""}`,
    );
    refresh();
  });
}

export async function desativarCoordenadorAction(input: { id: number }) {
  return executar(async () => {
    const u = await exigirPermissao("admin");
    const { id } = z.object({ id: zId }).parse(input);
    if (id === u.id) throw new ErroDeRegra("Você não pode desativar a si mesmo.");
    await repo.desativarCoordenador(id);
    await registrar(u, "acesso", `Desativou o coordenador ${id}`);
    refresh();
  });
}

/**
 * Link de acesso para quem esqueceu a senha: só administrador gera, vale 24 horas e uma vez só.
 * O link aparece só nesta resposta; o banco guarda o hash e o registro de atividades não tem o link.
 */
export async function gerarLinkAcessoAction(input: { id: number }) {
  return executar(async () => {
    const u = await exigirPermissao("admin");
    const { id } = z.object({ id: zId }).parse(input);
    const c = await repo.coordenadorPorId(id);
    if (!c) throw new ErroDeRegra("Coordenador não encontrado ou desativado.");
    const token = gerarToken();
    await criarLinkAcesso({
      coordenadorId: c.id,
      criadoPor: u.id,
      tokenHash: hashDoToken(token),
      expiraEm: new Date(Date.now() + VALIDADE_HORAS * 3_600_000),
    });
    // O endereço que o administrador está usando (o APP_URL pode ser o endereço interno da Vercel).
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const protocolo = h.get("x-forwarded-proto") ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host ?? "") ? "http" : "https");
    const origem = host ? `${protocolo}://${host}` : env().APP_URL;
    const url = `${origem}/login/link/${token}`;
    await registrar(u, "acesso", `Gerou um link de acesso para ${c.nome} (@${c.usuario}), válido por ${VALIDADE_HORAS} horas`);
    return { url, mensagem: mensagemDoLink(c.nome, url), telefone: c.telefoneWhatsapp };
  });
}
