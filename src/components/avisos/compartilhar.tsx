"use client";

import { useState } from "react";
import { cx } from "../ui";

/**
 * Manda a foto do banner + o texto para o WhatsApp (ou outro app) pelo menu de
 * compartilhar do celular. Onde o navegador não deixa mandar arquivo (computador),
 * baixa a imagem e copia o texto: é só colar no WhatsApp e anexar a imagem.
 */
export function BotaoCompartilhar({
  urlImagem,
  nomeArquivo,
  texto,
  className,
}: {
  urlImagem: string;
  nomeArquivo: string;
  texto: string | null;
  className?: string;
}) {
  const [estado, setEstado] = useState<"livre" | "preparando" | "baixado">("livre");

  async function compartilhar() {
    setEstado("preparando");
    try {
      const blob = await (await fetch(urlImagem)).blob();
      const arquivo = new File([blob], nomeArquivo, { type: "image/png" });
      const dados = { files: [arquivo], text: texto ?? undefined };
      if (navigator.canShare?.(dados)) {
        await navigator.share(dados).catch(() => undefined); // cancelar não é erro
        setEstado("livre");
        return;
      }
      // Sem compartilhar arquivo: baixa a imagem e copia o texto.
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = nomeArquivo;
      a.click();
      URL.revokeObjectURL(a.href);
      if (texto) await navigator.clipboard.writeText(texto);
      setEstado("baixado");
      setTimeout(() => setEstado("livre"), 6000);
    } catch {
      setEstado("livre");
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        disabled={estado === "preparando"}
        onClick={compartilhar}
        className={cx(
          "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1fa855] px-5 py-3 text-sm font-bold text-white transition hover:brightness-95 disabled:opacity-50",
        )}
      >
        {estado === "preparando" ? "Preparando…" : "Mandar no WhatsApp (foto + texto)"}
      </button>
      {estado === "baixado" && (
        <p role="status" className="mt-2 text-xs text-suave">
          Imagem baixada e texto copiado. No WhatsApp, anexe a imagem e cole o texto.
        </p>
      )}
    </div>
  );
}
