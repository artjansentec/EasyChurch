"use client";

import { useSyncExternalStore } from "react";
import { cx } from "../ui";

function assinar(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

/** Botão "Modo escuro" do menu lateral. Guarda a escolha no navegador. */
export function AlternarTema({ className, compacto }: { className?: string; compacto?: boolean }) {
  const escuro = useSyncExternalStore(
    assinar,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );

  function alternar() {
    const novo = !escuro;
    document.documentElement.classList.toggle("dark", novo);
    try {
      localStorage.setItem("tema", novo ? "escuro" : "claro");
    } catch {}
  }

  if (compacto) {
    return (
      <button
        type="button"
        role="switch"
        aria-checked={escuro}
        aria-label="Modo escuro"
        onClick={alternar}
        className={cx("flex size-9 items-center justify-center rounded-full text-lg hover:bg-superficie", className)}
      >
        {escuro ? "☀️" : "🌙"}
      </button>
    );
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={escuro}
      onClick={alternar}
      className={cx("flex w-full items-center justify-between rounded-xl bg-fundo px-4 py-3 text-sm", className)}
    >
      Modo escuro
      <span className={cx("relative h-5 w-9 rounded-full transition", escuro ? "bg-dourado" : "bg-borda")}>
        <span
          className={cx(
            "absolute top-0.5 size-4 rounded-full bg-white shadow transition-all",
            escuro ? "left-[18px]" : "left-0.5",
          )}
        />
      </span>
    </button>
  );
}
