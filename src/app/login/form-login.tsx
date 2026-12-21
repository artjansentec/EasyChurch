"use client";

import { useActionState } from "react";
import { entrarAction, type EstadoLogin } from "@/actions/auth";
import Link from "next/link";
import { CampoSenha } from "@/components/campo-senha";
import { Botao } from "@/components/ui";

const campo =
  "rounded-xl border border-borda bg-superficie px-4 py-3.5 text-sm outline-none focus:border-dourado";

export function FormLogin() {
  const [estado, enviar, pendente] = useActionState<EstadoLogin, FormData>(entrarAction, {});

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
      <CampoSenha
        name="senha"
        required
        autoComplete="current-password"
        aria-label="Senha"
        placeholder="Senha"
        className={campo}
      />
      <Botao disabled={pendente} className="py-3.5">
        {pendente ? "Entrando…" : "Entrar"}
      </Botao>
      {estado.erro && (
        <p role="alert" className="text-sm text-vermelho">
          {estado.erro}
        </p>
      )}
      <Link href="/login/recuperar" className="self-center py-1 text-sm font-bold text-dourado-texto">
        Esqueci a senha
      </Link>
    </form>
  );
}
