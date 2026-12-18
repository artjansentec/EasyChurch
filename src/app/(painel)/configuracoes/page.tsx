import { Suspense } from "react";
import { listarCoordenadores } from "@/db/repos/coordenadores";
import { listarPessoas } from "@/db/repos/pessoas";
import { Cabecalho, Carregando, Cartao, Selo } from "@/components/ui";
import { exigirLogin, temPermissao } from "@/lib/auth";
import { ultimaRotina } from "@/casos-de-uso/rotina";
import { contaDaIgreja, googleConfigurado } from "@/integracoes/google/oauth";
import { FormCoordenador } from "./form-coordenador";
import { AcoesGoogle } from "./google";

// Sem desenho no Figma ainda: tela simples para gerenciar os coordenadores.
export default function PaginaConfiguracoes(props: PageProps<"/configuracoes">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
    </Suspense>
  );
}

const RETORNO_GOOGLE: Record<string, { ok: boolean; texto: string }> = {
  conectado: { ok: true, texto: "Conta Google conectada. Os convites da escala começam a sair agora." },
  off: { ok: false, texto: "Falta configurar GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET na Vercel." },
  permissoes: { ok: false, texto: "Marque as duas permissões (Agenda e Gmail) na tela do Google e tente de novo." },
  "sem-refresh": { ok: false, texto: "O Google não liberou o acesso contínuo. Tente conectar de novo." },
  "so-admin": { ok: false, texto: "Só administradores conectam a conta da igreja." },
  google: { ok: false, texto: "Não deu para falar com o Google. Tente de novo." },
};

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const PERMISSAO = { admin: "Administrador", escala: "Mexe na escala", consulta: "Só consulta" } as const;

async function Conteudo({ searchParams }: { searchParams: PageProps<"/configuracoes">["searchParams"] }) {
  const usuario = await exigirLogin();
  if (!temPermissao(usuario, "admin")) {
    return (
      <>
        <Cabecalho titulo="Configurações" />
        <p className="mt-6 text-sm text-suave">Só administradores mexem nas configurações.</p>
      </>
    );
  }
  const [coordenadores, pessoas, conta, rotina, { google }] = await Promise.all([
    listarCoordenadores(),
    listarPessoas(),
    contaDaIgreja(),
    ultimaRotina(),
    searchParams,
  ]);
  const retorno = typeof google === "string" ? RETORNO_GOOGLE[google] : undefined;

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Configurações" subtitulo="Conta Google da igreja, coordenadores e rotina diária" />
      {retorno && (
        <p className={`mt-6 rounded-xl p-3 text-sm ${retorno.ok ? "bg-verde-claro text-verde" : "bg-vermelho-claro text-vermelho"}`}>
          {retorno.texto}
        </p>
      )}
      <Cartao className="mt-6 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-bold">Conta Google da igreja</h2>
          <Selo tom={conta && !conta.erro ? "verde" : "neutro"}>{conta ? (conta.erro ? "Com problema" : "Conectada") : "Não conectada"}</Selo>
        </div>
        <p className="mt-2 text-sm text-suave">
          {conta
            ? `Convites da agenda e e-mails saem de ${conta.email}.`
            : "Conecte a conta Google da igreja para enviar os convites da escala no Google Agenda e os lembretes por e-mail."}
        </p>
        {conta?.erro && <p className="mt-2 text-sm text-vermelho">{conta.erro}</p>}
        {googleConfigurado() ? (
          <AcoesGoogle conectada={Boolean(conta)} />
        ) : (
          <p className="mt-3 text-sm text-vermelho">Falta configurar GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET na Vercel.</p>
        )}
        <div className="mt-5 border-t border-borda pt-4 text-sm">
          <p className="font-bold">Rotina diária (todo dia às 8h)</p>
          {rotina ? (
            <p className="mt-1 text-suave">
              Última vez: {dataHora.format(new Date(rotina.quando))}.{" "}
              {rotina.erro ?? rotina.aviso ??
                `Agenda: ${rotina.agenda?.criados ?? 0} convite(s) enviado(s), ${rotina.agenda?.removidos ?? 0} cancelado(s). E-mails: ${rotina.emails?.enviados ?? 0} enviado(s)${rotina.emails?.pendentes ? `, ${rotina.emails.pendentes} para amanhã` : ""}.`}
            </p>
          ) : (
            <p className="mt-1 text-suave">Ainda não rodou.</p>
          )}
        </div>
      </Cartao>
      <Cartao className="mt-6 p-5">
        <h2 className="font-bold">Coordenadores</h2>
        <ul className="mt-3">
          {coordenadores.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-borda py-3 text-sm last:border-0">
              <span className="font-bold">{c.nome}</span>
              <span className="text-suave">{c.emailLogin}</span>
              <span className="ml-auto">
                <Selo tom={c.ativo ? "dourado" : "neutro"}>{c.ativo ? PERMISSAO[c.permissao] : "Desativado"}</Selo>
              </span>
            </li>
          ))}
        </ul>
      </Cartao>
      <Cartao className="mt-6 p-5">
        <h2 className="mb-4 font-bold">Adicionar ou alterar coordenador</h2>
        <FormCoordenador pessoas={pessoas.filter((p) => p.ativo).map((p) => ({ id: p.id, nome: p.nome, email: p.email ?? "" }))} />
      </Cartao>
    </div>
  );
}
