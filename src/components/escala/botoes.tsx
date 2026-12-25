"use client";

import { useState, useTransition } from "react";
import { gerarEscalaAction, refazerDomingoAction } from "@/actions/escala";
import { Botao, classeBotao, cx } from "../ui";

/** Copia o texto pronto para o WhatsApp. */
export function BotaoCopiar({
  texto,
  className,
  variante = "primario",
  rotulo = "Copiar texto",
}: {
  texto: string | null;
  rotulo?: string;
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
      {copiado ? "Copiado ✓" : rotulo}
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

/** Refaz a escala de um domingo. Pergunta antes; trocas feitas à mão ficam, se não marcar a opção. */
export function BotaoRefazerDomingo({ data, gerada }: { data: string; gerada: boolean }) {
  const [aberto, setAberto] = useState(false);
  const [tudo, setTudo] = useState(false);
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);

  const refazer = () =>
    iniciar(async () => {
      const r = await refazerDomingoAction({ data, refazerTravadas: tudo });
      if (!r.ok) return setMsg({ ok: false, texto: r.erro });
      const vazias = r.dados.alertas.filter((a) => a.tipo === "vaga_vazia").length;
      setMsg({
        ok: true,
        texto: (gerada ? "Domingo refeito" : "Domingo gerado") + (vazias ? ` · ${vazias} vaga(s) sem ninguém` : ""),
      });
      setAberto(false);
      setTudo(false);
      setTimeout(() => setMsg(null), 5000);
    });

  return (
    <div className={cx(aberto && "w-full")}>
      {!aberto ? (
        <button
          type="button"
          onClick={() => (gerada ? setAberto(true) : refazer())}
          disabled={pendente}
          className={classeBotao("secundario")}
        >
          {pendente ? "Gerando…" : gerada ? "Refazer este domingo" : "Gerar este domingo"}
        </button>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-borda bg-superficie p-4">
          <p className="text-sm">
            Refazer a escala deste domingo? As pessoas são escolhidas de novo pela regra.
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={tudo}
              onChange={(e) => setTudo(e.target.checked)}
              className="mt-0.5 accent-[var(--dourado)]"
            />
            <span>
              Refazer também as trocas e edições feitas à mão
              <span className="block text-xs text-suave">Sem marcar, elas continuam como estão.</span>
            </span>
          </label>
          <div className="flex gap-2">
            <Botao className="flex-1 sm:flex-none" disabled={pendente} onClick={refazer}>
              {pendente ? "Refazendo…" : "Refazer"}
            </Botao>
            <Botao variante="secundario" className="flex-1 sm:flex-none" disabled={pendente} onClick={() => setAberto(false)}>
              Cancelar
            </Botao>
          </div>
        </div>
      )}
      {msg && (
        <p role="status" className={cx("mt-2 text-sm", msg.ok ? "text-verde" : "text-vermelho")}>
          {msg.texto}
        </p>
      )}
    </div>
  );
}
