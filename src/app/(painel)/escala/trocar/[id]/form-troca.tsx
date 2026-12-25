"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useTransition } from "react";
import { editarVagaAction, escalarVisitanteAction, registrarFaltaAction } from "@/actions/escala";
import { BotaoCopiar } from "@/components/escala/botoes";
import { Botao, classeBotao, cx, Rotulo } from "@/components/ui";

export interface Opcao {
  pessoaId: number;
  nome: string;
  nivel: "gosta" | "pode";
  vezesNaFuncao: number;
  acumula: boolean;
  jaEBackup?: boolean;
}

/** Fora das sugestões da regra: escolhida pelo coordenador, com o aviso do porquê. */
export interface OutraOpcao {
  pessoaId: number;
  nome: string;
  vezesNaFuncao: number;
  aviso: string;
}

export function vezes(n: number) {
  return n === 1 ? "1 vez" : `${n} vezes`;
}

interface PropsTroca {
  escalacaoId: number;
  temTitular: boolean;
  funcao: string;
  semanas: number;
  previsto: Opcao | null;
  outras: Opcao[];
  outrasPessoas: OutraOpcao[];
  /** Backup da escala que hoje não passa na regra: aparece no topo, com o aviso. */
  previstoFora: OutraOpcao | null;
  voltar: string;
}

/**
 * Com `cacheComponents`, o Next guarda esta tela escondida ao sair. Sem recomeçar o formulário,
 * abrir a mesma vaga de novo mostraria o "Troca feita" da vez anterior.
 */
export function FormTroca(props: PropsTroca) {
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((v) => v + 1), []);
  return <Formulario key={visita} {...props} />;
}

function Formulario(props: PropsTroca) {
  const { previsto, previstoFora, outras, funcao, semanas } = props;
  const [marcado, setEscolhido] = useState<number | null>(null);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [visitante, setVisitante] = useState("");
  const [nomeVisitante, setNomeVisitante] = useState<string | null>(null);

  // Enquanto ninguém é marcado (ou se o marcado saiu da lista), vale a primeira sugestão.
  const opcoes: { pessoaId: number; nome: string }[] = previsto
    ? [previsto, ...outras]
    : previstoFora
      ? [previstoFora, ...outras]
      : outras;
  const opcao =
    [...opcoes, ...props.outrasPessoas].find((o) => o.pessoaId === marcado) ?? opcoes[0];
  const escolhido = opcao?.pessoaId ?? null;
  const [entrou, setEntrou] = useState<string | null>(null);
  const nomeEscolhido = nomeVisitante ?? entrou ?? opcao?.nome;

  function escalarVisitante(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    iniciar(async () => {
      const r = await escalarVisitanteAction({ escalacaoId: props.escalacaoId, nome: visitante });
      if (!r.ok) return setErro(r.erro);
      setNomeVisitante(visitante.trim());
      setFeito(true);
    });
  }

  function confirmar() {
    if (escolhido === null) return;
    setErro(null);
    iniciar(async () => {
      if (props.temTitular) {
        const r = await registrarFaltaAction({ escalacaoId: props.escalacaoId, escolhidoId: escolhido });
        if (!r.ok) return setErro(r.erro);
        setAviso(r.dados.aviso);
      } else {
        const r = await editarVagaAction({ escalacaoId: props.escalacaoId, pessoaId: escolhido });
        if (!r.ok) return setErro(r.erro);
      }
      // A lista muda depois da troca: guarda o nome para a mensagem.
      setEntrou(opcao?.nome ?? null);
      setFeito(true);
    });
  }

  if (feito) {
    return (
      <div className="mt-6 flex flex-col gap-4">
        <p className="rounded-xl bg-verde-claro p-3 text-sm font-bold text-verde">
          Troca feita: {nomeEscolhido} {nomeVisitante ? "(visitante) " : ""}está escalado.
        </p>
        {aviso && (
          <>
            <Rotulo>Aviso para {nomeEscolhido}</Rotulo>
            <pre className="rounded-xl bg-whats p-3.5 font-sans text-[13px] whitespace-pre-wrap">{aviso}</pre>
            <BotaoCopiar texto={aviso} />
          </>
        )}
        <Link href={props.voltar} className={classeBotao("secundario")}>
          Voltar para a escala
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-col gap-3">
      {previsto && (
        <CartaoOpcao
          opcao={previsto}
          destaque
          selecionado={escolhido === previsto.pessoaId}
          onClick={() => setEscolhido(previsto.pessoaId)}
          detalhe={`${previsto.nivel === "gosta" ? "Gosta" : "Pode fazer"} de ${funcao} · ${vezes(previsto.vezesNaFuncao)} nas últimas ${semanas} semanas`}
        />
      )}

      {previstoFora && (
        <CartaoOpcao
          opcao={previstoFora}
          destaque
          selecionado={escolhido === previstoFora.pessoaId}
          onClick={() => setEscolhido(previstoFora.pessoaId)}
          detalhe={`${previstoFora.aviso} · ${vezes(previstoFora.vezesNaFuncao)} nas últimas ${semanas} semanas`}
        />
      )}
      {outras.length > 0 && <p className="mt-2 text-sm font-bold">Outras opções</p>}
      {outras.map((o) => (
        <CartaoOpcao
          key={o.pessoaId}
          opcao={o}
          selecionado={escolhido === o.pessoaId}
          onClick={() => setEscolhido(o.pessoaId)}
          detalhe={`${o.nivel === "gosta" ? "Gosta" : "Pode fazer"} · ${vezes(o.vezesNaFuncao)}${o.acumula ? " · já tem função no dia" : ""}`}
        />
      ))}
      {!previsto && !previstoFora && outras.length === 0 && (
        <p className="text-sm text-suave">
          Ninguém com preferência por {funcao} está livre neste domingo.
          {props.outrasPessoas.length > 0 && " Escolha em Outras pessoas."}
        </p>
      )}
      <OutrasPessoas
        lista={props.outrasPessoas}
        escolhido={escolhido}
        onEscolher={setEscolhido}
        abrir={opcoes.length === 0}
      />

      <Botao className="mt-4 w-full" disabled={pendente || escolhido === null} onClick={confirmar}>
        {pendente ? "Salvando…" : `Confirmar troca e avisar ${nomeEscolhido ?? ""}`.trim()}
      </Botao>
      {erro && <p className="text-sm text-vermelho">{erro}</p>}
      <p className="text-center text-xs text-suave">O aviso não informa o motivo da falta.</p>

      <form onSubmit={escalarVisitante} className="mt-4 flex flex-col gap-2 border-t border-borda pt-4">
        <label htmlFor="visitante" className="text-sm font-bold">
          Ou um visitante
        </label>
        <p className="text-xs text-suave">Alguém de fora que vai fazer {funcao}. Não precisa cadastrar.</p>
        <div className="flex gap-2">
          <input
            id="visitante"
            value={visitante}
            onChange={(e) => setVisitante(e.target.value)}
            placeholder="Nome do visitante"
            maxLength={60}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado"
          />
          <Botao variante="secundario" disabled={pendente || visitante.trim().length < 2}>
            Escalar
          </Botao>
        </div>
      </form>
    </div>
  );
}

/**
 * Quem não está nas sugestões (não marcou preferência para a função ou já tem outra função no
 * dia). Fica fechado, a não ser que não haja sugestão nenhuma.
 */
export function OutrasPessoas({
  lista,
  escolhido,
  onEscolher,
  abrir,
}: {
  lista: OutraOpcao[];
  escolhido: number | null;
  onEscolher: (id: number) => void;
  abrir: boolean;
}) {
  if (lista.length === 0) return null;
  return (
    <details open={abrir} className="group mt-2 rounded-2xl border border-borda">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold">
        Outras pessoas ({lista.length})
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-4 text-suave transition group-open:rotate-180">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="flex flex-col gap-2 px-3 pb-3">
        <p className="px-1 text-xs text-suave">Fora da regra da escala: confira o aviso de cada uma antes de escolher.</p>
        {lista.map((o) => (
          <CartaoOpcao
            key={o.pessoaId}
            opcao={o}
            selecionado={escolhido === o.pessoaId}
            onClick={() => onEscolher(o.pessoaId)}
            detalhe={`${o.aviso} · ${vezes(o.vezesNaFuncao)}`}
          />
        ))}
      </div>
    </details>
  );
}

export function CartaoOpcao({
  opcao,
  detalhe,
  destaque,
  selecionado,
  onClick,
}: {
  opcao: { nome: string };
  detalhe: string;
  destaque?: boolean;
  selecionado: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selecionado}
      onClick={onClick}
      className={cx(
        "flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left",
        selecionado ? "border-dourado bg-dourado-claro/50" : "border-borda hover:border-dourado/50",
      )}
    >
      <div className={destaque ? "" : "flex w-full items-center justify-between gap-3"}>
        {destaque && <p className="text-[11px] font-bold tracking-wide text-dourado-texto">BACKUP PREVISTO</p>}
        <p className={cx("font-bold", destaque ? "text-lg" : "text-sm")}>{opcao.nome}</p>
        <p className={cx("text-xs text-suave", destaque && "mt-1")}>{detalhe}</p>
      </div>
      <span
        className={cx(
          "size-5 shrink-0 rounded-full border-2",
          selecionado ? "border-dourado bg-dourado shadow-[inset_0_0_0_3px_var(--superficie)]" : "border-borda",
        )}
      />
    </button>
  );
}
