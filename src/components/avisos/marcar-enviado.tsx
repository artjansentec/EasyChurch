"use client";

import { useState, useTransition } from "react";
import { marcarAvisoAction } from "@/actions/avisos";
import { cx } from "../ui";

/** "Marcar como enviado" / "✓ Enviado por Ana às 10h · desfazer". */
export function MarcarEnviado({
  chave,
  enviado,
  podeMarcar,
  compacto,
}: {
  chave: string;
  /** Quem marcou e quando ("Ana às 10h"); null = ainda não enviado. */
  enviado: string | null;
  podeMarcar: boolean;
  compacto?: boolean;
}) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const mudar = (valor: boolean) =>
    iniciar(async () => {
      setErro(null);
      const r = await marcarAvisoAction({ chave, enviado: valor });
      if (!r.ok) setErro(r.erro);
    });

  if (enviado) {
    return (
      <span className="flex flex-wrap items-center gap-x-2 text-xs">
        <span className="rounded-full bg-verde-claro px-2.5 py-1 font-bold text-verde">✓ Enviado por {enviado}</span>
        {podeMarcar && (
          <button type="button" disabled={pendente} onClick={() => mudar(false)} className="text-suave underline">
            desfazer
          </button>
        )}
        {erro && <span className="text-vermelho">{erro}</span>}
      </span>
    );
  }
  if (!podeMarcar) return <span className="text-xs text-suave">Não enviado</span>;
  return (
    <span className={cx("flex flex-col gap-1", compacto ? "items-start sm:items-end" : "")}>
      <button
        type="button"
        disabled={pendente}
        onClick={() => mudar(true)}
        className={cx(
          "rounded-lg border border-borda bg-superficie font-bold text-texto hover:border-verde hover:text-verde disabled:opacity-60",
          compacto ? "px-2.5 py-1 text-xs" : "w-full px-4 py-3 text-sm",
        )}
      >
        {pendente ? "Marcando…" : "Marcar como enviado"}
      </button>
      {erro && <span className="text-xs text-vermelho">{erro}</span>}
    </span>
  );
}
