"use client";

import { useActionState } from "react";
import { type EstadoLogin, pedirLinkAction } from "@/actions/auth";
import { Botao } from "@/components/ui";

export function FormLogin() {
  const [estado, enviar, pendente] = useActionState<EstadoLogin, FormData>(pedirLinkAction, {
    enviado: false,
  });

  if (estado.enviado) {
    return (
      <p className="mt-6 rounded-xl bg-verde-claro p-4 text-sm text-verde">
        Se este e-mail for de um coordenador, o link chega em instantes. Confira a caixa de entrada.
      </p>
    );
  }

  return (
    <form action={enviar} className="mt-6 flex flex-col gap-3">
      <input
        name="email"
        type="email"
        required
        autoComplete="email"
        aria-label="E-mail"
        placeholder="seu@email.com"
        className="rounded-xl border border-borda bg-superficie px-4 py-3.5 text-sm outline-none focus:border-dourado"
      />
      <Botao disabled={pendente} className="py-3.5">
        {pendente ? "Enviando…" : "Enviar link"}
      </Botao>
      {estado.erro && <p className="text-sm text-vermelho">{estado.erro}</p>}
    </form>
  );
}
