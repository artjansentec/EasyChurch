"use client";

import { useOptimistic, useTransition } from "react";
import { definirPreferenciaAction } from "@/actions/pessoas";
import { cx } from "../ui";

export type Nivel = "gosta" | "pode" | "nunca";

export const ROTULO: Record<Nivel, string> = { gosta: "Gosta", pode: "Pode", nunca: "Nunca" };
export const ESTILO: Record<Nivel, string> = {
  gosta: "bg-verde-claro text-verde",
  pode: "bg-dourado-claro text-dourado-texto",
  nunca: "bg-fundo text-suave",
};
const PROXIMO: Record<Nivel, Nivel> = { gosta: "pode", pode: "nunca", nunca: "gosta" };

/** `funcaoIds`: mais de uma quando as funções andam juntas (Ceia e Oferta). */
function useNivel(pessoaId: number, funcaoIds: number[], inicial: Nivel) {
  const [nivel, setOtimista] = useOptimistic(inicial);
  const [pendente, iniciar] = useTransition();
  const mudar = (novo: Nivel) =>
    iniciar(async () => {
      setOtimista(novo);
      await definirPreferenciaAction({ pessoaId, funcaoIds, nivel: novo });
    });
  return { nivel, pendente, mudar };
}

/** Célula da matriz (computador): um clique avança Gosta → Pode → Nunca. */
export function CelulaPreferencia(p: { pessoaId: number; funcaoIds: number[]; funcao: string; nivel: Nivel }) {
  const { nivel, pendente, mudar } = useNivel(p.pessoaId, p.funcaoIds, p.nivel);
  return (
    <button
      type="button"
      onClick={() => mudar(PROXIMO[nivel])}
      aria-label={`${p.funcao}: ${ROTULO[nivel]}. Clique para mudar.`}
      className={cx("w-16 rounded-full py-1 text-xs font-bold transition", ESTILO[nivel], pendente && "opacity-60")}
    >
      {ROTULO[nivel]}
    </button>
  );
}

/** Linha do cadastro (celular): três botões Gosta / Pode / Nunca. */
export function SeletorPreferencia(p: { pessoaId: number; funcaoIds: number[]; funcao: string; nivel: Nivel }) {
  const { nivel, mudar } = useNivel(p.pessoaId, p.funcaoIds, p.nivel);
  return <BotoesNivel funcao={p.funcao} nivel={nivel} mudar={mudar} />;
}

/** Gosta / Pode / Nunca. Usado também no cadastro novo, antes de a pessoa existir. */
export function BotoesNivel(p: { funcao: string; nivel: Nivel; mudar: (n: Nivel) => void }) {
  const { nivel, mudar } = p;
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-borda bg-superficie px-4 py-3">
      <span className="text-sm font-bold">{p.funcao}</span>
      <div role="radiogroup" aria-label={p.funcao} className="flex gap-1.5">
        {(["gosta", "pode", "nunca"] as const).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={nivel === n}
            onClick={() => mudar(n)}
            className={cx(
              "rounded-full px-3 py-1 text-xs font-bold transition",
              nivel === n ? ESTILO[n] : "text-suave hover:bg-fundo",
              nivel === n && n === "nunca" && "ring-1 ring-borda",
            )}
          >
            {ROTULO[n]}
          </button>
        ))}
      </div>
    </div>
  );
}
