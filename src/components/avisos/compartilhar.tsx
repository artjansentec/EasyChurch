"use client";

import { useEffect, useState } from "react";

/**
 * Manda a foto do banner + o texto para o WhatsApp pelo menu de compartilhar do celular.
 * O WhatsApp (sobretudo no iPhone) costuma descartar o texto quando recebe uma imagem,
 * então o mesmo toque também copia o texto: é só colar na legenda.
 * A imagem é carregada antes do toque, porque o navegador só deixa copiar e compartilhar
 * logo depois do toque (sem esperar download).
 * Onde não dá para compartilhar arquivo (computador), baixa a imagem e copia o texto.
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
  /** Imagem já carregada (vale quando é a do aviso atual). */
  const [carregada, setCarregada] = useState<{ url: string; arquivo: File } | null>(null);
  const arquivo = carregada?.url === urlImagem ? carregada.arquivo : null;
  const pronto = arquivo !== null;
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    fetch(urlImagem)
      .then((r) => r.blob())
      .then((blob) => {
        if (!vivo) return;
        setCarregada({ url: urlImagem, arquivo: new File([blob], nomeArquivo, { type: blob.type || "image/png" }) });
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [urlImagem, nomeArquivo]);

  const avisar = (t: string) => {
    setAviso(t);
    setTimeout(() => setAviso(null), 8000);
  };

  function copiarTexto(): Promise<boolean> {
    if (!texto) return Promise.resolve(false);
    return navigator.clipboard.writeText(texto).then(
      () => true,
      () => false,
    );
  }

  function compartilhar() {
    const f = arquivo;
    if (!f) return;
    const dados = { files: [f], text: texto ?? undefined };
    if (navigator.canShare?.(dados)) {
      // Copia e compartilha no mesmo toque (sem esperar um pelo outro).
      const copiou = copiarTexto();
      navigator.share(dados).catch(() => undefined); // cancelar não é erro
      void copiou.then((ok) =>
        avisar(
          ok
            ? "Texto copiado. Se no WhatsApp a imagem for sem a mensagem, toque na legenda e cole."
            : "Se a mensagem não for junto, use Copiar texto e cole na legenda.",
        ),
      );
      return;
    }
    // Computador: baixa a imagem e copia o texto.
    const a = document.createElement("a");
    a.href = URL.createObjectURL(f);
    a.download = nomeArquivo;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    void copiarTexto().then((ok) =>
      avisar(ok ? "Imagem baixada e texto copiado. No WhatsApp, anexe a imagem e cole o texto." : "Imagem baixada."),
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        disabled={!pronto}
        onClick={compartilhar}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1fa855] px-5 py-3 text-sm font-bold text-white transition hover:brightness-95 disabled:opacity-60"
      >
        {pronto ? "Mandar no WhatsApp (foto + texto)" : "Preparando a imagem…"}
      </button>
      {aviso && (
        <p role="status" className="mt-2 text-xs text-suave">
          {aviso}
        </p>
      )}
    </div>
  );
}
