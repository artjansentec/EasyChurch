"use client";

import { useSyncExternalStore } from "react";
import { IconeLua, IconeSol } from "../icones";
import { cx } from "../ui";

function assinar(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

function aplicar(escuro: boolean) {
  document.documentElement.classList.toggle("dark", escuro);
  try {
    localStorage.setItem("tema", escuro ? "escuro" : "claro");
  } catch {}
}

/** Escolha do tema, Claro ou Escuro. Fica guardada no navegador. No celular, é um botão só. */
export function AlternarTema({ className, compacto }: { className?: string; compacto?: boolean }) {
  const escuro = useSyncExternalStore(
    assinar,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );

  if (compacto) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={escuro}
        aria-label="Modo escuro"
        onClick={() => aplicar(!escuro)}
        className={cx("flex size-11 items-center justify-center rounded-xl bg-superficie text-texto", className)}
      >
        {escuro ? <IconeSol className="size-5" /> : <IconeLua className="size-5" />}
      </button>
    );
  }

  return (
    <div role="group" aria-label="Tema" className={cx("grid grid-cols-2 gap-1 rounded-xl bg-fundo p-1", className)}>
      {[false, true].map((opcao) => (
        <button
          key={String(opcao)}
          type="button"
          aria-pressed={escuro === opcao}
          onClick={() => aplicar(opcao)}
          className={cx(
            "rounded-[9px] py-2.5 text-sm font-bold transition",
            escuro === opcao ? "bg-superficie text-texto shadow-sm dark:bg-[#26314f]" : "text-suave hover:text-texto",
          )}
        >
          {opcao ? "Escuro" : "Claro"}
        </button>
      ))}
    </div>
  );
}
