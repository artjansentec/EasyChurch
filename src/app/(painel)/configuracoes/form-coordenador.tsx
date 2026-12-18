"use client";

import { useState, useTransition } from "react";
import { salvarCoordenadorAction } from "@/actions/coordenadores";
import { Botao, cx } from "@/components/ui";

const campo = "w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado";

export function FormCoordenador({
  pessoas,
  coordenadores,
}: {
  pessoas: { id: number; nome: string }[];
  coordenadores: { pessoaId: number; usuario: string; permissao: "admin" | "escala" | "consulta"; telefoneWhatsapp: string | null }[];
}) {
  const [pessoaId, setPessoaId] = useState("");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [telefone, setTelefone] = useState("");
  const [permissao, setPermissao] = useState<"admin" | "escala" | "consulta">("escala");
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, iniciar] = useTransition();
  const jaExiste = coordenadores.some((c) => c.pessoaId === Number(pessoaId));

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        iniciar(async () => {
          const r = await salvarCoordenadorAction({
            pessoaId: Number(pessoaId),
            usuario,
            senha,
            telefoneWhatsapp: telefone,
            permissao,
          });
          if (r.ok) setSenha("");
          setMsg(r.ok ? { ok: true, texto: "Salvo. Passe o usuário e a senha para a pessoa." } : { ok: false, texto: r.erro });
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
            const c = coordenadores.find((x) => x.pessoaId === Number(e.target.value));
            setUsuario(c?.usuario ?? "");
            setPermissao(c?.permissao ?? "escala");
            setTelefone(c?.telefoneWhatsapp ?? "");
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
        Usuário
        <input
          required
          value={usuario}
          onChange={(e) => setUsuario(e.target.value)}
          placeholder="ex.: joao.silva"
          autoCapitalize="none"
          autoComplete="off"
          className={campo}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold text-suave">
        {jaExiste ? "Nova senha (deixe vazio para manter)" : "Senha"}
        <input
          type="password"
          required={!jaExiste}
          minLength={8}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="new-password"
          className={campo}
        />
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
