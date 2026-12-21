"use client";

import { useRef, useState, useTransition } from "react";
import { apagarFundoAction, enviarFundoAction, gerarFundoIAAction, usarFundoAction } from "@/actions/fundos";
import { SUGESTOES_FUNDO, urlFundoIA } from "@/lib/fundo-ia";
import { Botao, classeBotao, cx } from "./ui";

type Tipo = "escala" | "evento";
const ROTULO: Record<Tipo, string> = { escala: "Escala", evento: "Eventos" };
const SUGESTOES = Object.keys(SUGESTOES_FUNDO);

export function FundosBanner({
  fundos,
  emUso,
}: {
  fundos: { id: number; descricao: string; origem: "ia" | "envio" }[];
  emUso: Record<Tipo, number | null>;
}) {
  const [descricao, setDescricao] = useState("");
  const [pendente, iniciar] = useTransition();
  const [acao, setAcao] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  /** Se o servidor não conseguir, o mesmo pedido aberto no celular de quem usa (outra rede). */
  const [plano, setPlano] = useState<string | null>(null);

  const rodar = (nome: string, fn: () => Promise<{ ok: true } | { ok: false; erro: string }>, sucesso?: string) => {
    setMsg(null);
    setAcao(nome);
    iniciar(async () => {
      const r = await fn();
      setAcao(null);
      if (!r.ok) return setMsg({ ok: false, texto: r.erro });
      if (sucesso) setMsg({ ok: true, texto: sucesso });
    });
  };

  const gerar = (e: React.FormEvent) => {
    e.preventDefault();
    const semente = Math.floor(Math.random() * 1_000_000);
    setPlano(null);
    rodar(
      "gerar",
      async () => {
        const r = await gerarFundoIAAction({ descricao, semente, usarEm: "escala" });
        if (!r.ok) setPlano(urlFundoIA(descricao, semente));
        return r;
      },
      "Fundo novo pronto e já usado no banner da escala.",
    );
  };

  const enviar = () => {
    const f = arquivo.current?.files?.[0];
    if (!f) return;
    const dados = new FormData();
    dados.set("arquivo", f);
    dados.set("usarEm", "escala");
    // Imagem salva pelo link da IA: corta a marca do serviço também.
    if (plano) dados.set("origem", "ia");
    setPlano(null);
    rodar("enviar", () => enviarFundoAction(dados), "Imagem enviada e já usada no banner da escala.");
    if (arquivo.current) arquivo.current.value = "";
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="font-bold">Fundo dos banners</h3>
        <p className="mt-1 text-xs text-suave">
          A IA grátis cria só o fundo; datas e títulos continuam escritos pelo site. Não escreva nomes de pessoas na
          descrição.
        </p>
      </div>

      <form onSubmit={gerar} className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-1.5">
          {SUGESTOES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setDescricao(s)}
              className={cx(
                "rounded-full border px-3 py-1 text-xs font-bold",
                descricao === s ? "border-dourado bg-dourado-claro text-dourado-texto" : "border-borda text-suave hover:border-dourado/50",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descreva o fundo"
            maxLength={200}
            aria-label="Descrição do fundo"
            className="min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado"
          />
          <Botao disabled={pendente || descricao.trim().length < 3}>{acao === "gerar" ? "Gerando…" : "Gerar com IA"}</Botao>
        </div>
        <p className="text-xs text-suave">
          {acao === "gerar"
            ? "Pode levar até 1 minuto. O serviço é grátis e às vezes fica lento."
            : "Descreva em poucas palavras: paisagem, luz, flores, uma data especial. Grátis: 1 imagem a cada 45 segundos."}
        </p>
      </form>

      <div className="flex items-center gap-3 text-sm">
        <span className="text-suave">ou</span>
        <label className={classeBotao("secundario", cx("cursor-pointer px-4 py-2", pendente && "pointer-events-none opacity-50"))}>
          {acao === "enviar" ? "Enviando…" : "Enviar imagem"}
          <input ref={arquivo} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={enviar} />
        </label>
        <span className="text-xs text-suave">JPG, PNG ou WEBP até 4 MB</span>
      </div>

      {msg && (
        <p role="status" className={cx("text-sm", msg.ok ? "text-verde" : "text-vermelho")}>
          {msg.texto}
        </p>
      )}
      {plano && (
        <p className="rounded-xl bg-fundo p-3 text-xs">
          Outra forma:{" "}
          <a href={plano} target="_blank" rel="noreferrer noopener" className="font-bold text-dourado-texto underline">
            abrir a imagem aqui
          </a>
          , salvar no aparelho e usar <b>Enviar imagem</b>.
        </p>
      )}

      {fundos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {fundos.map((f) => {
            const usos = (Object.keys(ROTULO) as Tipo[]).filter((t) => emUso[t] === f.id);
            return (
              <li key={f.id} className="flex flex-col gap-1.5">
                <div className={cx("relative overflow-hidden rounded-xl border-2", usos.length ? "border-dourado" : "border-transparent")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/banner/fundo/${f.id}`} alt={f.descricao} loading="lazy" className="aspect-[4/5] w-full object-cover" />
                  {usos.length > 0 && (
                    <span className="absolute top-1 left-1 rounded-full bg-dourado px-2 py-0.5 text-[10px] font-bold text-white">
                      {usos.map((t) => ROTULO[t]).join(" · ")}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={`Apagar fundo ${f.descricao}`}
                    disabled={pendente}
                    onClick={() => confirm("Apagar este fundo?") && rodar("apagar", () => apagarFundoAction({ id: f.id }))}
                    className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-noite/70 text-xs text-white hover:bg-noite"
                  >
                    ✕
                  </button>
                </div>
                <p className="truncate text-[11px] text-suave" title={f.descricao}>
                  {f.origem === "ia" ? "IA · " : ""}
                  {f.descricao}
                </p>
                <div className="flex gap-1">
                  {(Object.keys(ROTULO) as Tipo[]).map((t) => {
                    const ativo = emUso[t] === f.id;
                    return (
                      <button
                        key={t}
                        type="button"
                        disabled={pendente}
                        aria-pressed={ativo}
                        onClick={() => rodar(t, () => usarFundoAction({ tipo: t, id: ativo ? null : f.id }))}
                        className={cx(
                          "flex-1 rounded-lg px-1 py-1 text-[11px] font-bold",
                          ativo ? "bg-dourado-claro text-dourado-texto" : "text-suave hover:bg-fundo",
                        )}
                      >
                        {ROTULO[t]}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {fundos.length > 0 && <p className="text-xs text-suave">Toque em Escala ou Eventos para usar o fundo; toque de novo para tirar.</p>}
    </div>
  );
}
