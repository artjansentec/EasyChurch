"use client";

/** Abre a janela de impressão (lá dá para escolher "Salvar como PDF"). */
export function BotaoImprimir() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl bg-[#b8913a] px-5 py-3 text-sm font-bold text-white print:hidden"
    >
      Imprimir ou salvar PDF
    </button>
  );
}
