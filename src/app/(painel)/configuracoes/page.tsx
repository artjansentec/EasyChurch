import { Suspense } from "react";
import { listarCoordenadores } from "@/db/repos/coordenadores";
import { listarPessoas } from "@/db/repos/pessoas";
import { Cabecalho, Carregando, Cartao, Selo } from "@/components/ui";
import { exigirLogin, temPermissao } from "@/lib/auth";
import { FormCoordenador } from "./form-coordenador";

// Sem desenho no Figma ainda: tela simples para gerenciar os coordenadores.
export default function PaginaConfiguracoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

const PERMISSAO = { admin: "Administrador", escala: "Mexe na escala", consulta: "Só consulta" } as const;

async function Conteudo() {
  const usuario = await exigirLogin();
  if (!temPermissao(usuario, "admin")) {
    return (
      <>
        <Cabecalho titulo="Configurações" />
        <p className="mt-6 text-sm text-suave">Só administradores mexem nas configurações.</p>
      </>
    );
  }
  const [coordenadores, pessoas] = await Promise.all([listarCoordenadores(), listarPessoas()]);

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Configurações" subtitulo="Quem entra no painel e quais números o bot aceita" />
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
