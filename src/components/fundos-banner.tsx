"use client";

import { useRef, useState, useTransition } from "react";
import {
  apagarFundoAction,
  enviarFundoAction,
  gerarFundoIAAction,
  usarFundoAction,
  usarFundoNoEventoAction,
} from "@/actions/fundos";
import {
  descricaoRecusada,
  type FinalidadeFundo,
  MAX_DESCRICAO,
  OCASIOES,
  RESUMO_BRIEF,
  PRAZO_TENTATIVAS_SEG,
  sugestoesDa,
  urlFundoIA,
} from "@/lib/fundo-ia";
import { useRouter } from "next/navigation";
import { irParaBanner } from "./avisos/escolha-banner";
import { Selecao } from "./campos";
import { Botao, classeBotao, cx } from "./ui";

type Tipo = "escala" | "evento";
const ROTULO: Record<Tipo, string> = { escala: "Escala", evento: "Eventos" };
const ORDEM_OCASIOES = Object.keys(OCASIOES) as FinalidadeFundo[];

interface EventoProximo {
  id: number;
  titulo: string;
  /** dd/mm */
  data: string;
  fundoId: number | null;
  tipo: string | null;
}

/** Onde usar o fundo aprovado: banner da escala, padrão dos eventos ou um evento só. */
type Destino = Tipo | `ev:${number}`;

/** Destino sugerido: o aviso aberto na tela, se combina com a ocasião; senão um evento do mesmo tipo. */
function destinoSugerido(f: FinalidadeFundo, eventos: EventoProximo[], alvo: Destino): Destino {
  const o = OCASIOES[f];
  if (o.banner === "escala") return "escala";
  if (alvo.startsWith("ev:")) return alvo;
  const doTipo = eventos.find((e) => e.tipo === f);
  if (doTipo) return `ev:${doTipo.id}`;
  const chave = o.rotulo.toLowerCase().split(" ")[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(0, 6);
  const ev =
    f !== "evento" &&
    eventos.find((e) =>
      e.titulo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(chave),
    );
  return ev ? `ev:${ev.id}` : "evento";
}

export function FundosBanner({
  fundos,
  emUso,
  eventos,
  alvo,
}: {
  fundos: { id: number; descricao: string; origem: "ia" | "envio" }[];
  emUso: Record<Tipo, number | null>;
  eventos: EventoProximo[];
  /** Aviso aberto na tela: o fundo novo vai para ele (escala ou ev:ID). */
  alvo: Destino;
}) {
  const router = useRouter();
  const eventoAlvo = eventos.find((e) => `ev:${e.id}` === alvo);
  const [descricao, setDescricao] = useState("");
  // A ocasião começa pelo aviso aberto: escala → culto; evento → o tipo dele.
  const [finalidade, setFinalidade] = useState<FinalidadeFundo>(
    eventoAlvo ? (eventoAlvo.tipo && eventoAlvo.tipo in OCASIOES ? (eventoAlvo.tipo as FinalidadeFundo) : "evento") : "culto",
  );
  const [destino, setDestino] = useState<Destino>(alvo);
  const sugestoes = Object.keys(sugestoesDa(finalidade));
  const [pendente, iniciar] = useTransition();
  const [acao, setAcao] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  /** Se o servidor não conseguir, o mesmo pedido aberto no celular de quem usa (outra rede). */
  const [plano, setPlano] = useState<string | null>(null);
  /** Geração com IA em andamento: a tela tenta de novo sozinha enquanto o serviço está cheio. */
  const [fila, setFila] = useState<{
    tentativa: number;
    restante: number;
    motivo: string | null;
  } | null>(null);
  const cancelado = useRef(false);
  /** Fundo recém-gerado esperando aprovação: nada da IA vai para o banner sem alguém olhar antes. */
  const [previa, setPrevia] = useState<number | null>(null);
  const ocupado = pendente || fila !== null;

  const rodar = (
    nome: string,
    fn: () => Promise<{ ok: true } | { ok: false; erro: string }>,
    sucesso?: string,
  ) => {
    setMsg(null);
    setAcao(nome);
    iniciar(async () => {
      const r = await fn();
      setAcao(null);
      if (!r.ok) return setMsg({ ok: false, texto: r.erro });
      if (sucesso) setMsg({ ok: true, texto: sucesso });
    });
  };

  const gerar = async (e: React.FormEvent) => {
    e.preventDefault();
    const recusa = descricaoRecusada(descricao);
    if (recusa) return setMsg({ ok: false, texto: recusa });
    let semente = Math.floor(Math.random() * 1_000_000);
    const inicio = Date.now();
    cancelado.current = false;
    setPlano(null);
    setMsg(null);
    setPrevia(null);
    for (
      let tentativa = 1;
      ;
      tentativa++, semente = Math.floor(Math.random() * 1_000_000)
    ) {
      setFila((f) => ({ tentativa, restante: 0, motivo: f?.motivo ?? null }));
      // Queda de conexão ou servidor demorando: conta como "cheio" e tenta de novo.
      const r = await gerarFundoIAAction({
        descricao,
        semente,
        finalidade,
      }).catch(() => ({
        ok: true as const,
        dados: {
          pronto: false as const,
          motivo: "A conexão caiu no meio do caminho.",
          esperaSeg: 10,
        },
      }));
      if (cancelado.current) break;
      if (!r.ok) {
        setMsg({ ok: false, texto: r.erro });
        break;
      }
      if (r.dados.pronto) {
        setDestino(destinoSugerido(finalidade, eventos, alvo));
        setPrevia(r.dados.id);
        break;
      }
      const espera = r.dados.esperaSeg;
      if ((Date.now() - inicio) / 1000 + espera > PRAZO_TENTATIVAS_SEG) {
        setMsg({
          ok: false,
          texto:
            "A IA grátis continua cheia. Tente mais tarde ou use o link abaixo.",
        });
        setPlano(urlFundoIA(descricao, semente, finalidade));
        break;
      }
      // Contagem regressiva na tela até a próxima tentativa.
      for (let s = espera; s > 0 && !cancelado.current; s--) {
        setFila({ tentativa, restante: s, motivo: r.dados.motivo });
        await new Promise((ok) => setTimeout(ok, 1000));
      }
      if (cancelado.current) break;
    }
    setFila(null);
  };

  const cancelar = () => {
    cancelado.current = true;
    setFila(null);
    setMsg({ ok: false, texto: "Geração cancelada." });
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
    rodar(
      "enviar",
      () => enviarFundoAction(dados),
      "Imagem enviada e já usada no banner da escala.",
    );
    if (arquivo.current) arquivo.current.value = "";
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="font-bold">
          Fundo do banner{" "}
          <span className="font-normal text-suave">
            · {eventoAlvo ? eventoAlvo.titulo : alvo === "evento" ? "Padrão dos eventos e aniversariantes" : "Escala de domingo"}
          </span>
        </h3>
        <p className="mt-1 text-xs text-suave">
          A IA grátis cria só o fundo; datas e títulos continuam escritos pelo
          site. Não escreva nomes de pessoas na descrição.
        </p>
      </div>

      <form onSubmit={gerar} className="flex flex-col gap-2">
        <Selecao
          rotulo="Para que é o fundo?"
          value={finalidade}
          opcoes={ORDEM_OCASIOES.map((o) => ({ value: o, label: OCASIOES[o].rotulo }))}
          onChange={(f) => {
            // Sugestão da ocasião anterior não vale para a nova.
            if (descricao in sugestoesDa(finalidade)) setDescricao("");
            setFinalidade(f);
          }}
        />
        <div className="flex flex-wrap gap-1.5">
          {sugestoes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setDescricao(s)}
              className={cx(
                "rounded-full border px-3 py-1 text-xs font-bold",
                descricao === s
                  ? "border-dourado bg-dourado-claro text-dourado-texto"
                  : "border-borda text-suave hover:border-dourado/50",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Descreva a cena. Ex.: campo de trigo ao entardecer, uma cruz de madeira simples ao longe, céu com nuvens douradas"
          maxLength={MAX_DESCRICAO}
          rows={3}
          aria-label="Descrição do fundo"
          className="w-full resize-none rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado"
        />
        <div className="flex items-start justify-between gap-3">
          <details className="text-xs text-suave">
            <summary className="cursor-pointer font-bold">
              Direção da igreja (vai sempre junto)
            </summary>
            <p className="mt-1">{OCASIOES[finalidade].resumo}</p>
            <p className="mt-1">{RESUMO_BRIEF}</p>
          </details>
          <span className="shrink-0 text-[11px] text-suave">
            {descricao.length}/{MAX_DESCRICAO}
          </span>
        </div>
        <Botao
          className="self-end"
          disabled={ocupado || descricao.trim().length < 3}
        >
          {fila ? "Gerando…" : "Gerar com IA"}
        </Botao>
        {fila ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 rounded-xl bg-dourado-claro/60 p-3 text-sm"
          >
            <span className="size-4 shrink-0 animate-spin rounded-full border-2 border-dourado border-t-transparent" />
            <span className="flex-1">
              {fila.restante > 0 ? (
                <>
                  <b>Na fila da IA.</b> {fila.motivo} Tentando de novo em{" "}
                  {fila.restante} s (tentativa {fila.tentativa + 1}).
                </>
              ) : (
                <>
                  <b>Gerando o fundo…</b>
                  {fila.tentativa > 1
                    ? ` Tentativa ${fila.tentativa}.`
                    : " Pode levar até 1 minuto."}
                </>
              )}
              <span className="block text-xs text-suave">
                Pode deixar esta tela aberta; o site tenta sozinho.
              </span>
            </span>
            <button
              type="button"
              onClick={cancelar}
              className="text-xs font-bold text-dourado-texto underline"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <p className="text-xs text-suave">
            Dica: frases curtas e concretas funcionam melhor (a IA entende
            inglês melhor que português). Com pessoas, sai sempre em
            bonequinhos de desenho. Grátis: 1 imagem a cada 45 segundos.
          </p>
        )}
      </form>

      <div className="flex items-center gap-3 text-sm">
        <span className="text-suave">ou</span>
        <label
          className={classeBotao(
            "secundario",
            cx(
              "cursor-pointer px-4 py-2",
              ocupado && "pointer-events-none opacity-50",
            ),
          )}
        >
          {acao === "enviar" ? "Enviando…" : "Enviar imagem"}
          <input
            ref={arquivo}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={enviar}
          />
        </label>
        <span className="text-xs text-suave">JPG, PNG ou WEBP até 4 MB</span>
      </div>

      {previa !== null && (
        <div className="flex gap-4 rounded-2xl border-2 border-dourado p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/banner/fundo/${previa}`}
            alt="Fundo gerado pela IA"
            className="aspect-[4/5] w-32 shrink-0 rounded-xl object-cover"
          />
          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-sm font-bold">Confira o fundo antes de usar</p>
            <p className="text-xs text-suave">
              A IA pode errar. Se a imagem não for adequada para a igreja,
              descarte.
            </p>
            <div className="mt-auto flex flex-wrap gap-2">
              <Selecao
                ariaLabel="Onde usar o fundo"
                tamanho="pequeno"
                className="w-full"
                value={destino}
                onChange={setDestino}
                opcoes={[
                  { value: "escala" as Destino, label: "Banner da escala de domingo" },
                  { value: "evento" as Destino, label: "Todos os eventos (fundo padrão)" },
                  ...eventos.map((e) => ({
                    value: `ev:${e.id}` as Destino,
                    label: `Só no evento: ${e.titulo}`,
                    detalhe: e.data,
                  })),
                ]}
              />
              <Botao
                className="px-3 py-2 text-xs"
                disabled={ocupado}
                onClick={() =>
                  rodar(
                    "usar",
                    async () => {
                      const r = destino.startsWith("ev:")
                        ? await usarFundoNoEventoAction({
                            eventoId: Number(destino.slice(3)),
                            id: previa,
                          })
                        : await usarFundoAction({
                            tipo: destino as Tipo,
                            id: previa,
                          });
                      if (r.ok) {
                        setPrevia(null);
                        // Mostra na tela o banner que recebeu o fundo.
                        if (destino !== "evento" && destino !== alvo) irParaBanner(router, destino);
                      }
                      return r;
                    },
                    destino === "escala"
                      ? "Fundo aprovado e usado no banner da escala."
                      : destino === "evento"
                        ? "Fundo aprovado e usado como padrão dos eventos."
                        : `Fundo aprovado e usado no evento ${eventos.find((e) => `ev:${e.id}` === destino)?.titulo ?? ""}.`,
                  )
                }
              >
                Usar
              </Botao>
              <Botao
                variante="secundario"
                className="px-3 py-2 text-xs"
                disabled={ocupado}
                onClick={() =>
                  rodar(
                    "descartar",
                    async () => {
                      const r = await apagarFundoAction({ id: previa });
                      if (r.ok) setPrevia(null);
                      return r;
                    },
                    "Fundo descartado.",
                  )
                }
              >
                Descartar
              </Botao>
            </div>
          </div>
        </div>
      )}
      {msg && !fila && (
        <p
          role="status"
          className={cx("text-sm", msg.ok ? "text-verde" : "text-vermelho")}
        >
          {msg.texto}
        </p>
      )}
      {plano && (
        <p className="rounded-xl bg-fundo p-3 text-xs">
          Outra forma:{" "}
          <a
            href={plano}
            target="_blank"
            rel="noreferrer noopener"
            className="font-bold text-dourado-texto underline"
          >
            abrir a imagem aqui
          </a>
          , salvar no aparelho e usar <b>Enviar imagem</b>.
        </p>
      )}

      {fundos.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {fundos.map((f) => {
            const usos = [
              ...(Object.keys(ROTULO) as Tipo[])
                .filter((t) => emUso[t] === f.id)
                .map((t) => ROTULO[t]),
              ...eventos.filter((e) => e.fundoId === f.id).map((e) => e.titulo),
            ];
            return (
              <li key={f.id} className="flex flex-col gap-1.5">
                <div
                  className={cx(
                    "relative overflow-hidden rounded-xl border-2",
                    usos.length ? "border-dourado" : "border-transparent",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/banner/fundo/${f.id}`}
                    alt={f.descricao}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover"
                  />
                  {usos.length > 0 && (
                    <span className="absolute top-1 left-1 max-w-[calc(100%-2.5rem)] truncate rounded-full bg-dourado px-2 py-0.5 text-[10px] font-bold text-no-dourado">
                      {usos.join(" · ")}
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label={`Apagar fundo ${f.descricao}`}
                    disabled={pendente}
                    onClick={() =>
                      confirm("Apagar este fundo?") &&
                      rodar("apagar", () => apagarFundoAction({ id: f.id }))
                    }
                    className="absolute top-1 right-1 grid size-6 place-items-center rounded-full bg-noite/70 text-xs text-white hover:bg-noite"
                  >
                    ✕
                  </button>
                </div>
                <p
                  className="truncate text-[11px] text-suave"
                  title={f.descricao}
                >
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
                        onClick={() =>
                          rodar(t, () =>
                            usarFundoAction({
                              tipo: t,
                              id: ativo ? null : f.id,
                            }),
                          )
                        }
                        className={cx(
                          "flex-1 rounded-lg px-1 py-1 text-[11px] font-bold",
                          ativo
                            ? "bg-dourado-claro text-dourado-texto"
                            : "text-suave hover:bg-fundo",
                        )}
                      >
                        {ROTULO[t]}
                      </button>
                    );
                  })}
                </div>
                {eventos.length > 0 && (
                  <Selecao
                    ariaLabel={`Usar o fundo ${f.descricao} em um evento`}
                    tamanho="pequeno"
                    placeholder="Evento…"
                    value=""
                    disabled={pendente}
                    opcoes={eventos.map((e) => ({
                      value: String(e.id),
                      label: `${e.fundoId === f.id ? "✓ " : ""}${e.titulo}`,
                      detalhe: e.data,
                    }))}
                    onChange={(v) => {
                      const ev = eventos.find((x) => x.id === Number(v));
                      if (!ev) return;
                      rodar("evento", () =>
                        usarFundoNoEventoAction({
                          eventoId: ev.id,
                          id: ev.fundoId === f.id ? null : f.id,
                        }),
                      );
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {fundos.length > 0 && (
        <p className="text-xs text-suave">
          Toque em Escala ou Eventos (padrão de todos os eventos) para usar o
          fundo; toque de novo para tirar. Em Evento… escolha um evento só
          para ele (✓ = já usa; escolher de novo tira).
        </p>
      )}
    </div>
  );
}
