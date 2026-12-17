"use client";

import { useActionState } from "react";
import { type EstadoLogin, pedirLinkAction } from "@/actions/auth";

export function FormLogin() {
  const [estado, enviar, pendente] = useActionState<EstadoLogin, FormData>(pedirLinkAction, {
    enviado: false,
  });

  if (estado.enviado) {
    return (
      <p className="mt-6">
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
        placeholder="seu@email.com"
        className="rounded border px-3 py-2"
      />
      <button disabled={pendente} className="rounded bg-black px-3 py-2 text-white disabled:opacity-50">
        {pendente ? "Enviando…" : "Receber link"}
      </button>
      {estado.erro && <p className="text-sm text-red-700">{estado.erro}</p>}
    </form>
  );
}
