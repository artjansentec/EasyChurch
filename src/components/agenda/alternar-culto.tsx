"use client";

import { useTransition } from "react";
import { definirCultoAction } from "@/actions/escala";
import { cx } from "../ui";

/** Marca ou desmarca um domingo como "sem culto" (exceção). */
export function AlternarCulto({ data, temCulto, className }: { data: string; temCulto: boolean; className?: string }) {
  const [pendente, iniciar] = useTransition();
  return (
    <button
      type="button"
      disabled={pendente}
      onClick={() => {
        if (temCulto && !confirm("Marcar este domingo como SEM culto? A escala dele será apagada.")) return;
        iniciar(async () => void (await definirCultoAction({ data, temCulto: !temCulto })));
      }}
      className={cx("text-xs font-bold text-dourado-texto hover:underline disabled:opacity-50", className)}
    >
      {temCulto ? "Marcar sem culto" : "Voltar a ter culto"}
    </button>
  );
}
