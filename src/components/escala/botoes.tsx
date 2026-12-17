"use client";

import { useState, useTransition } from "react";
import { gerarEscalaAction } from "@/actions/escala";
import { Botao } from "../ui";

/** Copia o texto pronto para o WhatsApp. */
export function BotaoCopiar({
  texto,
  className,
  variante = "primario",
}: {
  texto: string | null;
  className?: string;
  variante?: "primario" | "secundario";
}) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Botao
      variante={variante}
      className={className}
      disabled={!texto}
      onClick={async () => {
        if (!texto) return;
        await navigator.clipboard.writeText(texto);
        setCopiado(true);
        setTimeout(() => setCopiado(false), 2000);
      }}
    >
      {copiado ? "Copiado ✓" : "Copiar texto"}
    </Botao>
  );
}

/** Gera a escala de hoje até o fim do terceiro mês. Vagas travadas não mudam. */
export function BotaoGerar({
  inicio,
  fim,
  rotulo = "Gerar próximos meses",
  className,
}: {
  inicio: string;
  fim: string;
  rotulo?: string;
  className?: string;
}) {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="contents">
      <Botao
        variante="secundario"
        className={className}
        disabled={pendente}
        onClick={() =>
          iniciar(async () => {
            const r = await gerarEscalaAction({ inicio, fim });
            if (!r.ok) return setMsg(r.erro);
            const vazias = r.dados.alertas.filter((a) => a.tipo === "vaga_vazia").length;
            setMsg(
              `${r.dados.datas.length} domingos gerados` +
                (vazias ? ` · ${vazias} vaga(s) sem ninguém disponível` : ""),
            );
            setTimeout(() => setMsg(null), 5000);
          })
        }
      >
        {pendente ? "Gerando…" : rotulo}
      </Botao>
      {msg && (
        <p role="status" className="fixed top-4 left-1/2 z-30 -translate-x-1/2 rounded-xl bg-noite px-4 py-2 text-sm text-white shadow-lg">
          {msg}
        </p>
      )}
    </div>
  );
}
