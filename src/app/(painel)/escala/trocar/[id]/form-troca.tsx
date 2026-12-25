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
  const { previsto, outras, funcao, semanas } = props;
  const [marcado, setEscolhido] = useState<number | null>(null);
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [feito, setFeito] = useState(false);
  const [visitante, setVisitante] = useState("");
  const [nomeVisitante, setNomeVisitante] = useState<string | null>(null);

  // Enquanto ninguém é marcado (ou se o marcado saiu da lista), vale a primeira opção.
  const opcoes = previsto ? [previsto, ...outras] : outras;
  const opcao = opcoes.find((o) => o.pessoaId === marcado) ?? opcoes[0];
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
      {!previsto && outras.length === 0 && (
        <p className="text-sm text-suave">Ninguém disponível para esta função neste domingo.</p>
      )}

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

export function CartaoOpcao({
  opcao,
  detalhe,
  destaque,
  selecionado,
  onClick,
}: {
  opcao: Opcao;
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
