"use client";

import { useState, useTransition } from "react";
import { desconectarGoogleAction, emailDeTesteAction, rodarRotinaAction } from "@/actions/google";
import { Botao, classeBotao } from "@/components/ui";

/** Botões da conta Google da igreja. */
export function AcoesGoogle({ conectada }: { conectada: boolean }) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  const rodar = (fn: () => Promise<{ ok: true; texto: string } | { ok: false; texto: string }>) =>
    iniciar(async () => setMsg(await fn()));

  if (!conectada) {
    return (
      <a href="/api/auth/google?modo=conectar" className={classeBotao("primario", "mt-4")}>
        Conectar conta Google da igreja
      </a>
    );
  }
  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        <Botao
          disabled={pendente}
          onClick={() =>
            rodar(async () => {
              const r = await rodarRotinaAction();
              if (!r.ok) return { ok: false, texto: r.erro };
              const a = r.dados.agenda;
              const e = r.dados.emails;
              return {
                ok: true,
                texto: `Agenda: ${a?.criados ?? 0} convite(s) enviado(s), ${a?.removidos ?? 0} cancelado(s). E-mails: ${e?.enviados ?? 0} enviado(s).`,
              };
            })
          }
        >
          {pendente ? "Rodando…" : "Rodar rotina agora"}
        </Botao>
        <Botao
          variante="secundario"
          disabled={pendente}
          onClick={() =>
            rodar(async () => {
              const r = await emailDeTesteAction();
              return r.ok ? { ok: true, texto: `E-mail de teste enviado para ${r.dados}.` } : { ok: false, texto: r.erro };
            })
          }
        >
          Enviar e-mail de teste
        </Botao>
        <Botao
          variante="secundario"
          disabled={pendente}
          onClick={() => {
            if (!confirm("Desconectar a conta Google? Convites e e-mails param até conectar de novo.")) return;
            rodar(async () => {
              const r = await desconectarGoogleAction();
              return r.ok ? { ok: true, texto: "Conta desconectada." } : { ok: false, texto: r.erro };
            });
          }}
        >
          Desconectar
        </Botao>
      </div>
      {msg && (
        <p role="status" className={`mt-3 rounded-xl p-3 text-sm ${msg.ok ? "bg-verde-claro text-verde" : "bg-vermelho-claro text-vermelho"}`}>
          {msg.texto}
        </p>
      )}
    </div>
  );
}
