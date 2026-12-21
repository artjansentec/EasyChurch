"use client";

import { useActionState } from "react";
import { type EstadoRecuperar, recuperarSenhaAction } from "@/actions/auth";
import { CampoSenha } from "@/components/campo-senha";
import { Botao } from "@/components/ui";

const campo = "rounded-xl border border-borda bg-superficie px-4 py-3.5 text-sm outline-none focus:border-dourado";

export function FormRecuperar() {
  const [estado, enviar, pendente] = useActionState<EstadoRecuperar, FormData>(recuperarSenhaAction, {});
  return (
    <form action={enviar} className="mt-6 flex flex-col gap-3">
      <input
        name="usuario"
        required
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-label="Usuário"
        placeholder="Usuário"
        className={campo}
      />
      <CampoSenha name="codigo" required autoComplete="off" aria-label="Código de recuperação" placeholder="Código de recuperação" className={campo} />
      <CampoSenha name="nova" required minLength={8} autoComplete="new-password" aria-label="Nova senha" placeholder="Nova senha (8 ou mais caracteres)" className={campo} />
      <CampoSenha name="repetida" required minLength={8} autoComplete="new-password" aria-label="Repita a nova senha" placeholder="Repita a nova senha" className={campo} />
      <Botao disabled={pendente} className="py-3.5">
        {pendente ? "Salvando…" : "Salvar nova senha e entrar"}
      </Botao>
      {estado.erro && (
        <p role="alert" className="text-sm text-vermelho">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
