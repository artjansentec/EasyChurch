"use client";

import { useState, useTransition } from "react";
import { salvarCeiaOfertaAction } from "@/actions/configuracoes";
import { cx } from "@/components/ui";

/** Chave "Quem faz a Ceia também faz a Oferta". */
export function CeiaOferta({ juntas: salvo }: { juntas: boolean }) {
  // Muda na hora; se der erro, volta ao que está salvo.
  const [juntas, setJuntas] = useState(salvo);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  return (
    <div className="mt-3 flex flex-col gap-2">
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input
          type="checkbox"
          role="switch"
          checked={juntas}
          disabled={pendente}
          onChange={(e) => {
            const valor = e.target.checked;
            setJuntas(valor);
            iniciar(async () => {
              const r = await salvarCeiaOfertaAction({ juntas: valor });
              if (!r.ok) setJuntas(!valor);
              setMsg(
                !r.ok
                  ? { ok: false, texto: r.erro }
                  : valor
                    ? { ok: true, texto: r.dados.ajustados ? `Juntas. A Oferta de ${r.dados.ajustados} domingo(s) passou para quem faz a Ceia.` : "Juntas." }
                    : { ok: true, texto: "Separadas. Confira a preferência de Oferta de cada pessoa e regere os próximos meses se quiser." },
              );
            });
          }}
          className="mt-0.5 size-5 shrink-0 accent-dourado"
        />
        <span>
          <b>Quem faz a Ceia também faz a Oferta</b>
          <span className="block text-suave">
            Ligado: uma pessoa só, numa linha &quot;Ceia e Oferta&quot;. Desligado: duas funções, que podem ser de pessoas
            diferentes, cada uma com a sua preferência.
          </span>
        </span>
      </label>
      {msg && <p className={cx("text-sm", msg.ok ? "text-verde" : "text-vermelho")}>{msg.texto}</p>}
    </div>
  );
}
