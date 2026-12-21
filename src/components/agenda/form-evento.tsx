"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { atualizarEventoAction, criarEventoAction, removerEventoAction } from "@/actions/eventos";
import { type TipoEvento, rotuloDoTipo, TIPOS_EVENTO } from "@/lib/eventos";
import { CampoData, CampoHora, Selecao } from "../campos";
import { Botao, cx } from "../ui";

export interface EventoForm {
  id?: number;
  titulo: string;
  data: string;
  hora: string;
  local: string;
  descricao: string;
  tipo: TipoEvento;
  /** Último dia ("" = um dia só). */
  ate: string;
}

const campo = "w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado";

export function FormEvento({ inicial, aoTerminar }: { inicial: EventoForm; aoTerminar: string }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  // "+ Evento" em outro dia do calendário: troca só a data, sem perder o que já foi digitado.
  const [dataInicial, setDataInicial] = useState(inicial.data);
  if (inicial.data !== dataInicial) {
    setDataInicial(inicial.data);
    setD({ ...d, data: inicial.data });
  }

  /** Muda a data e leva o calendário da Agenda para o mês e o dia escolhidos. */
  function mudarData(data: string) {
    setD({ ...d, data, ate: d.ate && d.ate < data ? data : d.ate });
    const q = new URLSearchParams(window.location.search);
    q.set("mes", data.slice(0, 7));
    q.set("data", data);
    router.replace(`/agenda?${q}`, { scroll: false });
  }
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const muda = (k: keyof EventoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setD({ ...d, [k]: e.target.value });

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    if (!d.data || !d.hora) return setErro("Escolha a data e a hora.");
    iniciar(async () => {
      const dados = { titulo: d.titulo, data: d.data, hora: d.hora, local: d.local, descricao: d.descricao, tipo: d.tipo, ate: d.ate };
      const r = d.id ? await atualizarEventoAction({ id: d.id, ...dados }) : await criarEventoAction(dados);
      if (!r.ok) return setErro(r.erro);
      router.push(aoTerminar);
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Título
        <input required value={d.titulo} onChange={muda("titulo")} placeholder="Culto de Fim de Ano" className={campo} />
      </label>
      <Selecao
        rotulo="Tipo de evento (aparece no banner)"
        value={d.tipo}
        onChange={(tipo) => setD({ ...d, tipo })}
        opcoes={TIPOS_EVENTO.map((t) => ({ value: t, label: rotuloDoTipo(t) }))}
      />
      {/* Um embaixo do outro: o painel é estreito e a data por extenso precisa de espaço. */}
      <div className="grid gap-3">
        <CampoData rotulo={d.ate ? "Primeiro dia" : "Data"} value={d.data} onChange={mudarData} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={d.ate !== ""}
            onChange={(e) => setD({ ...d, ate: e.target.checked ? d.data : "" })}
            className="size-4 accent-[var(--dourado)]"
          />
          Mais de um dia (acampamento, viagem…)
        </label>
        {d.ate !== "" && (
          <CampoData rotulo="Último dia" value={d.ate} min={d.data} onChange={(ate) => setD({ ...d, ate })} />
        )}
        <CampoHora rotulo="Hora" value={d.hora} onChange={(hora) => setD({ ...d, hora })} required />
      </div>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Local
        <input value={d.local} onChange={muda("local")} placeholder="Templo principal" className={campo} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Descrição
        <textarea value={d.descricao} onChange={muda("descricao")} rows={3} className={campo} />
      </label>
      <div className="mt-1 flex gap-3">
        <Botao className="flex-1" disabled={pendente}>
          {pendente ? "Salvando…" : d.id ? "Salvar" : "Criar evento"}
        </Botao>
        {d.id && (
          <Botao
            type="button"
            variante="secundario"
            disabled={pendente}
            onClick={() => {
              if (!confirm("Apagar este evento?")) return;
              iniciar(async () => {
                const r = await removerEventoAction({ id: d.id! });
                if (!r.ok) return setErro(r.erro);
                router.push(aoTerminar);
              });
            }}
          >
            Apagar
          </Botao>
        )}
      </div>
      {erro && <p className={cx("text-sm text-vermelho")}>{erro}</p>}
    </form>
  );
}
