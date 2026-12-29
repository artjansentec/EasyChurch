"use client";

import { useActionState } from "react";
import { entrarPeloLinkAction, type EstadoLink } from "@/actions/auth";
import { CampoSenha } from "@/components/campo-senha";
import { Botao } from "@/components/ui";

const campo = "rounded-xl border border-borda bg-superficie px-4 py-3.5 text-sm outline-none focus:border-dourado";

export function FormLink({ token, usuario }: { token: string; usuario: string }) {
  const [estado, enviar, pendente] = useActionState<EstadoLink, FormData>(entrarPeloLinkAction, {});
  return (
    <form action={enviar} className="mt-6 flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      {/* Para o gerenciador de senhas do celular guardar usuário + senha juntos. */}
      <input type="text" name="usuario" value={usuario} autoComplete="username" readOnly hidden />
      <CampoSenha name="nova" required minLength={8} autoComplete="new-password" aria-label="Nova senha" placeholder="Nova senha (8 ou mais caracteres)" className={campo} />
      <CampoSenha name="repetida" required minLength={8} autoComplete="new-password" aria-label="Repita a nova senha" placeholder="Repita a nova senha" className={campo} />
      <Botao disabled={pendente} className="py-3.5">
        {pendente ? "Entrando…" : "Criar senha e entrar"}
      </Botao>
      {estado.erro && (
        <p role="alert" className="text-sm text-vermelho">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
