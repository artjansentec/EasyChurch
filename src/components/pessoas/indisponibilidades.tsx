"use client";

import { useState, useTransition } from "react";
import { adicionarIndisponibilidadeAction, removerIndisponibilidadeAction } from "@/actions/pessoas";
import { formatarBR } from "@/domain/datas";
import { CampoPeriodo } from "../campos";
import { Botao } from "../ui";

interface Item {
  id: number;
  inicio: string;
  fim: string;
}

function periodo(i: Item) {
  return i.inicio === i.fim ? formatarBR(i.inicio).slice(0, 5) : `${formatarBR(i.inicio).slice(0, 5)} a ${formatarBR(i.fim).slice(0, 5)}`;
}

/** Datas indisponíveis: lista + adicionar (um dia ou um período). */
export function Indisponibilidades({ pessoaId, itens, hoje }: { pessoaId: number; itens: Item[]; hoje: string }) {
  const [aberto, setAberto] = useState(false);
  const [inicio, setInicio] = useState("");
  const [fim, setFim] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const futuras = itens.filter((i) => i.fim >= hoje);

  return (
    <div className="rounded-2xl border border-borda bg-superficie px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm">{futuras.length ? futuras.map(periodo).join(" · ") : <span className="text-suave">Nenhuma data marcada</span>}</p>
        <button type="button" onClick={() => setAberto(!aberto)} className="shrink-0 text-sm font-bold text-dourado-texto">
          {aberto ? "Fechar" : "+ Adicionar"}
        </button>
      </div>

      {aberto && (
        <div className="mt-3 flex flex-col gap-2 border-t border-borda pt-3">
          <CampoPeriodo
            rotulo="Dia ou período"
            inicio={inicio}
            fim={fim}
            min={hoje}
            onChange={(i, f) => {
              setInicio(i);
              setFim(f && f !== i ? f : "");
            }}
          />
          <Botao
            variante="suave"
            disabled={!inicio || pendente}
            onClick={() =>
              iniciar(async () => {
                setErro(null);
                const r = await adicionarIndisponibilidadeAction({ pessoaId, inicio, fim: fim || undefined });
                if (!r.ok) return setErro(r.erro);
                setInicio("");
                setFim("");
                setAberto(false);
              })
            }
          >
            Adicionar
          </Botao>
          {erro && <p className="text-sm text-vermelho">{erro}</p>}
        </div>
      )}

      {futuras.length > 0 && aberto && (
        <ul className="mt-3 flex flex-col gap-1 border-t border-borda pt-3 text-sm">
          {futuras.map((i) => (
            <li key={i.id} className="flex items-center justify-between">
              {periodo(i)}
              <button
                type="button"
                onClick={() => iniciar(async () => void (await removerIndisponibilidadeAction({ id: i.id })))}
                className="text-xs text-vermelho hover:underline"
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
