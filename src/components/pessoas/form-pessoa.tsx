"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { atualizarPessoaAction, criarPessoaAction } from "@/actions/pessoas";
import { diasNoMes, nomeDoMes } from "@/lib/aniversarios";
import { Selecao } from "../campos";
import { Botao, cx } from "../ui";
import { BotoesNivel, type Nivel } from "./preferencia";

export interface DadosForm {
  id?: number;
  nome: string;
  apelido: string;
  telefone: string;
  email: string;
  ativo: boolean;
  /** "MM-DD" ou "" (opcional, sem ano). */
  aniversario: string;
}

const campo =
  "w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado";

/** Linha de preferência no cadastro novo ("Ceia e Oferta" grava as duas funções). */
export interface GrupoForm {
  ids: number[];
  nome: string;
}

/**
 * Contato da pessoa (nome, nome na escala, WhatsApp, e-mail). Cria ou atualiza.
 * No cadastro novo (`grupos`), também marca as preferências. Depois de salvar, volta para a lista.
 */
export function FormPessoa({ inicial, grupos }: { inicial: DadosForm; grupos?: GrupoForm[] }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [prefs, setPrefs] = useState<Record<string, Nivel>>({});
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  // Aniversário em duas partes: dá para escolher o mês antes do dia.
  const [mesAniv, setMesAniv] = useState(inicial.aniversario.slice(0, 2));
  const [diaAniv, setDiaAniv] = useState(inicial.aniversario.slice(3, 5));
  const muda = (k: keyof DadosForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setD({ ...d, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    iniciar(async () => {
      if (!!mesAniv !== !!diaAniv) return setMsg({ ok: false, texto: "Escolha o dia e o mês do aniversário (ou deixe os dois vazios)." });
      const aniversario = mesAniv && diaAniv ? `${mesAniv}-${diaAniv}` : "";
      const dados = { nome: d.nome, apelido: d.apelido, telefone: d.telefone, email: d.email, ativo: d.ativo, aniversario };
      if (d.id) {
        const r = await atualizarPessoaAction({ id: d.id, ...dados });
        if (!r.ok) return setMsg({ ok: false, texto: r.erro });
      } else {
        const preferencias = (grupos ?? []).flatMap((g) =>
          g.ids.map((funcaoId) => ({ funcaoId, nivel: prefs[g.ids.join("-")] ?? ("nunca" as const) })),
        );
        const r = await criarPessoaAction({ ...dados, preferencias });
        if (!r.ok) return setMsg({ ok: false, texto: r.erro });
        // A tela fica guardada pelo Next: limpa para o próximo cadastro não vir preenchido.
        setD(inicial);
        setPrefs({});
        setMesAniv("");
        setDiaAniv("");
      }
      router.push("/pessoas");
    });
  }

  return (
    <form onSubmit={salvar} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Nome completo
        <input required value={d.nome} onChange={muda("nome")} className={campo} autoComplete="off" />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Nome na escala
        <input value={d.apelido} onChange={muda("apelido")} placeholder="Ex.: Tiago G" className={campo} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-bold text-suave">
          WhatsApp
          <input value={d.telefone} onChange={muda("telefone")} inputMode="tel" placeholder="(31) 99999-9999" className={campo} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-bold text-suave">
          E-mail
          <input value={d.email} onChange={muda("email")} type="email" placeholder="nome@email.com" className={campo} />
        </label>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] gap-3">
        <Selecao
          rotulo="Aniversário (opcional)"
          value={diaAniv}
          onChange={setDiaAniv}
          opcoes={[
            { value: "", label: "Dia" },
            ...Array.from({ length: mesAniv ? diasNoMes(Number(mesAniv)) : 31 }, (_, i) => {
              const v = String(i + 1).padStart(2, "0");
              return { value: v, label: String(i + 1) };
            }),
          ]}
        />
        <Selecao
          rotulo="Mês"
          value={mesAniv}
          onChange={(m) => {
            setMesAniv(m);
            if (m && Number(diaAniv) > diasNoMes(Number(m))) setDiaAniv("");
          }}
          opcoes={[
            { value: "", label: "Mês" },
            ...Array.from({ length: 12 }, (_, i) => ({
              value: String(i + 1).padStart(2, "0"),
              label: nomeDoMes(i + 1).replace(/^./, (c) => c.toUpperCase()),
            })),
          ]}
        />
      </div>
      {!d.id && grupos && grupos.length > 0 && (
        <fieldset className="mt-3 flex flex-col gap-2">
          <legend className="mb-1 text-[15px] font-bold">Preferências por função</legend>
          {grupos.map((g) => {
            const chave = g.ids.join("-");
            return (
              <BotoesNivel
                key={chave}
                funcao={g.nome}
                nivel={prefs[chave] ?? "nunca"}
                mudar={(n) => setPrefs({ ...prefs, [chave]: n })}
              />
            );
          })}
        </fieldset>
      )}
      {d.id && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={d.ativo} onChange={muda("ativo")} className="accent-[var(--dourado)]" />
          Ativa (entra na escala)
        </label>
      )}
      <Botao className="mt-2 w-full sm:w-auto sm:self-end" disabled={pendente}>
        {pendente ? "Salvando…" : d.id ? "Salvar" : "Cadastrar"}
      </Botao>
      {msg && <p className={cx("text-sm", msg.ok ? "text-verde" : "text-vermelho")}>{msg.texto}</p>}
    </form>
  );
}
