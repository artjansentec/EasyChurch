"use client";

import Link from "next/link";
import { useLayoutEffect, useState, useTransition } from "react";
import { desfazerFaltaAction, registrarFaltaAction } from "@/actions/escala";
import type { Desfazer } from "@/casos-de-uso/escala";
import { Botao, classeBotao, cx } from "../ui";
import { BotaoCopiar } from "./botoes";

export interface Pendencia {
  tipo: "nao_pode" | "vazia" | "backup_nao_pode";
  escalacaoId: number | null;
  funcao: string;
  nome: string | null;
  /** Backup que pode assumir com um toque. */
  backup: { id: number; nome: string } | null;
}

interface Props {
  pendencias: Pendencia[];
  podeEditar: boolean;
  total: number;
}

/** O que falta resolver no domingo, com a solução no próprio aviso. */
export function AvisoEscala(props: Props) {
  // O Next guarda a tela escondida ao sair (cacheComponents): recomeça, para não voltar com um "Desfazer" velho.
  const [visita, setVisita] = useState(0);
  useLayoutEffect(() => () => setVisita((v) => v + 1), []);
  return <Aviso key={visita} {...props} />;
}

interface Feito {
  texto: string;
  entrou: string | null;
  aviso: string | null;
  desfazer: Desfazer;
}

function Aviso({ pendencias, podeEditar, total }: Props) {
  const [pendente, iniciar] = useTransition();
  const [feito, setFeito] = useState<Feito | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const p = pendencias[0];

  function colocarBackup(p: Pendencia) {
    if (!p.escalacaoId || !p.backup) return;
    const { escalacaoId, backup } = p;
    setErro(null);
    iniciar(async () => {
      const r = await registrarFaltaAction({ escalacaoId, escolhidoId: backup.id });
      if (!r.ok) return setErro(r.erro);
      setFeito({
        texto: `${backup.nome} entrou em ${p.funcao} no lugar de ${p.nome}.`,
        entrou: backup.nome,
        aviso: r.dados.aviso,
        desfazer: r.dados.desfazer,
      });
    });
  }

  function desfazer(f: Feito) {
    setErro(null);
    iniciar(async () => {
      const r = await desfazerFaltaAction(f.desfazer);
      if (!r.ok) return setErro(r.erro);
      setFeito(null);
    });
  }

  return (
    <div role="status" className="flex flex-col gap-2">
      {feito && (
        <Faixa tom="feito" texto={feito.texto}>
          {feito.aviso && <BotaoCopiar texto={feito.aviso} rotulo={`Copiar aviso para ${feito.entrou}`} />}
          <Botao variante="secundario" disabled={pendente} onClick={() => desfazer(feito)}>
            Desfazer
          </Botao>
        </Faixa>
      )}
      {p ? (
        <Faixa tom="alerta" texto={descrever(p)} resto={pendencias.length - 1}>
          {podeEditar && p.escalacaoId && (
            <>
              {p.tipo === "nao_pode" && p.backup && (
                <Botao disabled={pendente} onClick={() => colocarBackup(p)}>
                  {pendente ? "Trocando…" : `Colocar ${p.backup.nome}, o backup`}
                </Botao>
              )}
              <Link
                href={`/escala/trocar/${p.escalacaoId}${p.tipo === "backup_nao_pode" ? "?quem=backup" : ""}`}
                className={classeBotao(p.tipo === "nao_pode" && p.backup ? "secundario" : "primario")}
              >
                {p.tipo === "nao_pode" ? "Escolher outra pessoa" : p.tipo === "vazia" ? "Escolher alguém" : "Escolher outro backup"}
              </Link>
            </>
          )}
        </Faixa>
      ) : (
        !feito && <Faixa tom="neutro" texto={`Escala completa: ${total} vagas preenchidas.`} />
      )}
      {erro && <p className="px-1 text-sm font-bold text-vermelho">{erro}</p>}
    </div>
  );
}

function descrever(p: Pendencia) {
  if (p.tipo === "vazia") return `${p.funcao} ainda está sem ninguém.`;
  if (p.tipo === "backup_nao_pode") return `${p.nome}, backup de ${p.funcao}, não pode neste domingo.`;
  return `${p.nome} não pode neste domingo e está em ${p.funcao}.`;
}

function Faixa({
  tom,
  texto,
  resto = 0,
  children,
}: {
  tom: "alerta" | "feito" | "neutro";
  texto: string;
  resto?: number;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cx(
        "flex min-h-[68px] flex-wrap items-center gap-x-5 gap-y-3 rounded-xl py-3 pr-3 pl-5",
        tom === "alerta" && "bg-vermelho-claro text-vermelho",
        tom === "feito" && "bg-verde-claro text-verde",
        tom === "neutro" && "border border-borda bg-superficie",
      )}
    >
      <p className="flex-[1_1_280px] text-[17px] leading-snug font-semibold">
        {texto}
        {resto > 0 && (
          <span className="block text-sm font-medium">
            {resto === 1 ? "Depois desta, falta resolver mais 1." : `Depois desta, faltam resolver mais ${resto}.`}
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">{children}</div>
    </div>
  );
}
