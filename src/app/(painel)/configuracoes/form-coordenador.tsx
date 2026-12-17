"use client";

import { useState, useTransition } from "react";
import { salvarCoordenadorAction } from "@/actions/coordenadores";
import { Botao, cx } from "@/components/ui";

const campo = "w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado";

export function FormCoordenador({ pessoas }: { pessoas: { id: number; nome: string; email: string }[] }) {
  const [pessoaId, setPessoaId] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [permissao, setPermissao] = useState<"admin" | "escala" | "consulta">("escala");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await salvarCoordenadorAction({
            pessoaId: Number(pessoaId),
            emailLogin: email,
            telefoneWhatsapp: telefone,
            permissao,
          });
          setMsg(r.ok ? { ok: true, texto: "Salvo." } : { ok: false, texto: r.erro });
        });
      }}
    >
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Pessoa
        <select
          required
          value={pessoaId}
          onChange={(e) => {
            setPessoaId(e.target.value);
            setEmail(pessoas.find((p) => p.id === Number(e.target.value))?.email ?? "");
          }}
          className={campo}
        >
          <option value="">Escolha…</option>
          {pessoas.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        Permissão
        <select value={permissao} onChange={(e) => setPermissao(e.target.value as typeof permissao)} className={campo}>
          <option value="admin">Administrador</option>
          <option value="escala">Mexe na escala</option>
          <option value="consulta">Só consulta</option>
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        E-mail de login
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        WhatsApp do bot (com DDI)
        <input value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="5531999999999" inputMode="tel" className={campo} />
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Botao disabled={pendente}>{pendente ? "Salvando…" : "Salvar coordenador"}</Botao>
        {msg && <p className={cx("text-sm", msg.ok ? "text-verde" : "text-vermelho")}>{msg.texto}</p>}
      </div>
    </form>
  );
}
