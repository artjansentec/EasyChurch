"use client";

import { useSyncExternalStore } from "react";
import { IconeMenuLateral } from "../icones";
import { cx } from "../ui";

const CLASSE = "menu-recolhido";

function assinar(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => obs.disconnect();
}

/** Recolhe o menu lateral (fica só com os ícones) ou abre de novo. Fica guardado no navegador. */
export function RecolherMenu({ className }: { className?: string }) {
  const recolhido = useSyncExternalStore(
    assinar,
    () => document.documentElement.classList.contains(CLASSE),
    () => false,
  );
  function alternar() {
    document.documentElement.classList.toggle(CLASSE, !recolhido);
    try {
      localStorage.setItem("menu", recolhido ? "aberto" : "recolhido");
    } catch {}
  }
  return (
    <button
      type="button"
      onClick={alternar}
      aria-expanded={!recolhido}
      title={recolhido ? "Abrir o menu" : undefined}
      className={cx(
        "flex min-h-10 items-center gap-3 rounded-xl px-3.5 text-sm font-bold text-suave hover:bg-fundo hover:text-texto recolhido:justify-center recolhido:px-0",
        className,
      )}
    >
      <IconeMenuLateral aberto={!recolhido} className="size-5" />
      <span className="recolhido:sr-only">{recolhido ? "Abrir o menu" : "Recolher menu"}</span>
    </button>
  );
}
