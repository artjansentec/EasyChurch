"use client";

import { useState, useTransition } from "react";
import { gerarLinkAcessoAction } from "@/actions/coordenadores";
import { classeBotao } from "@/components/ui";
import { linkDoWhatsapp, VALIDADE_HORAS } from "@/lib/link-acesso";

/**
 * "Link de acesso" na lista de coordenadores: para quem esqueceu a senha.
 * O link aparece só aqui, uma vez; gerar outro invalida o anterior.
 */
export function LinkDeAcesso({ id, nome }: { id: number; nome: string }) {
  const [gerado, setGerado] = useState<{ url: string; mensagem: string; telefone: string | null } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [pendente, iniciar] = useTransition();

  const gerar = () =>
    iniciar(async () => {
      setErro(null);
      setCopiado(false);
      const r = await gerarLinkAcessoAction({ id });
      if (r.ok) setGerado(r.dados);
      else setErro(r.erro);
    });

  return (
    <>
      <button
        type="button"
        onClick={gerar}
        disabled={pendente}
        aria-label={`Gerar link de acesso para ${nome}`}
        className="text-xs font-bold text-dourado-texto underline disabled:opacity-50"
      >
        {pendente ? "Gerando…" : gerado ? "Gerar outro link" : "Link de acesso"}
      </button>
      {erro && (
        <p role="alert" className="basis-full text-sm text-vermelho">
          {erro}
        </p>
      )}
      {gerado && (
        <div className="mt-2 flex basis-full flex-col gap-2 rounded-xl border border-dourado/40 bg-dourado-claro/40 p-3">
          <p className="text-xs text-suave">
            Mande só para {nome}. Quem abrir cria uma senha nova e já entra na conta. Vale por {VALIDADE_HORAS} horas e uma
            vez só.
          </p>
          <input
            readOnly
            value={gerado.url}
            aria-label={`Link de acesso de ${nome}`}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-lg border border-borda bg-superficie px-3 py-2 font-mono text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={classeBotao("secundario", "px-4 py-2 text-xs")}
              onClick={async () => {
                await navigator.clipboard.writeText(gerado.mensagem);
                setCopiado(true);
              }}
            >
              {copiado ? "Copiado ✓" : "Copiar mensagem"}
            </button>
            <a
              href={linkDoWhatsapp(gerado.mensagem, gerado.telefone)}
              target="_blank"
              rel="noreferrer"
              className={classeBotao("primario", "px-4 py-2 text-xs")}
            >
              Mandar no WhatsApp
            </a>
          </div>
        </div>
      )}
    </>
  );
}
