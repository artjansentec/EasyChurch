"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { atualizarEventoAction, criarEventoAction, removerEventoAction } from "@/actions/eventos";
import { Botao, cx } from "../ui";

export interface EventoForm {
  id?: number;
  titulo: string;
  data: string;
  hora: string;
  local: string;
  descricao: string;
}

const campo = "w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado";

export function FormEvento({ inicial, aoTerminar }: { inicial: EventoForm; aoTerminar: string }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const muda = (k: keyof EventoForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setD({ ...d, [k]: e.target.value });

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    iniciar(async () => {
      const dados = { titulo: d.titulo, data: d.data, hora: d.hora, local: d.local, descricao: d.descricao };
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
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs font-bold text-suave">
          Data
          <input required type="date" value={d.data} onChange={muda("data")} className={campo} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-suave">
          Hora
          <input required type="time" value={d.hora} onChange={muda("hora")} className={campo} />
        </label>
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
