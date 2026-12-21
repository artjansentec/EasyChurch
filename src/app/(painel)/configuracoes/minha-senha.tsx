"use client";

import { useState, useTransition } from "react";
import { trocarMinhaSenhaAction } from "@/actions/auth";
import { CampoSenha } from "@/components/campo-senha";
import { Botao, cx } from "@/components/ui";

const campo = "w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado";

export function FormMinhaSenha() {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await trocarMinhaSenhaAction({ atual, nova });
          if (r.ok) {
            setAtual("");
            setNova("");
          }
          setMsg(r.ok ? { ok: true, texto: "Senha trocada." } : { ok: false, texto: r.erro });
        });
      }}
    >
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Senha atual
        <CampoSenha
          required
          value={atual}
          onChange={(e) => setAtual(e.target.value)}
          autoComplete="current-password"
          className={campo}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Nova senha (8 ou mais caracteres)
        <CampoSenha
          required
          minLength={8}
          value={nova}
          onChange={(e) => setNova(e.target.value)}
          autoComplete="new-password"
          className={campo}
        />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Botao disabled={pendente}>{pendente ? "Salvando…" : "Trocar senha"}</Botao>
        {msg && <p className={cx("text-sm", msg.ok ? "text-verde" : "text-vermelho")}>{msg.texto}</p>}
      </div>
    </form>
  );
}
