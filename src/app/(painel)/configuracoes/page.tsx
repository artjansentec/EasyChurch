import Link from "next/link";
import { Suspense } from "react";
import { listarCoordenadores } from "@/db/repos/coordenadores";
import { listarPessoas } from "@/db/repos/pessoas";
import { Cabecalho, Carregando, Cartao, classeBotao, Selo } from "@/components/ui";
import { exigirLogin, temPermissao } from "@/lib/auth";
import { botConfigurado } from "@/integracoes/whatsapp";
import { env } from "@/lib/env";
import { codigoFraco } from "@/lib/recuperacao";
import { lerConfig } from "@/db/repos/config";
import { CHAVE_CEIA_OFERTA_JUNTAS, ceiaOfertaJuntas } from "@/domain/escala/juntas";
import { CeiaOferta } from "./ceia-oferta";
import { FormCoordenador } from "./form-coordenador";
import { FormMinhaSenha } from "./minha-senha";

// Sem desenho no Figma: tela simples para senha e coordenadores.
export default function PaginaConfiguracoes() {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo />
    </Suspense>
  );
}

const VARIAVEIS_BOT = ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID", "WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN"] as const;

const PERMISSAO = { admin: "Administrador", escala: "Mexe na escala", consulta: "Só consulta" } as const;

async function Conteudo() {
  const usuario = await exigirLogin();
  const minhaSenha = (
    <Cartao className="mt-6 p-5">
      <h2 className="mb-4 font-bold">Trocar minha senha</h2>
      <FormMinhaSenha />
    </Cartao>
  );
  if (!temPermissao(usuario, "admin")) {
    return (
      <div className="max-w-3xl">
        <Cabecalho titulo="Configurações" />
        {minhaSenha}
      </div>
    );
  }
  const [coordenadores, pessoas, juntas] = await Promise.all([
    listarCoordenadores(),
    listarPessoas(),
    lerConfig(CHAVE_CEIA_OFERTA_JUNTAS),
  ]);
  const comTelefone = coordenadores.filter((c) => c.ativo && c.telefoneWhatsapp).length;

  return (
    <div className="max-w-3xl">
      <Cabecalho titulo="Configurações" subtitulo="Sua senha e quem entra no painel" />
      {minhaSenha}
      <Cartao className="mt-6 p-5">
        <h2 className="font-bold">Ceia e Oferta</h2>
        <CeiaOferta juntas={ceiaOfertaJuntas(juntas)} />
      </Cartao>
      {codigoFraco(env()) && (
        <Cartao className="mt-6 border-dourado bg-dourado-claro/40 p-5">
          <h2 className="font-bold">Proteja o “Esqueci a senha”</h2>
          <p className="mt-1 text-sm text-suave">
            {env().CODIGO_RECUPERACAO
              ? "O código de recuperação é curto."
              : "O código de recuperação hoje é a senha inicial (ADMIN_SENHA)."}{" "}
            Crie na Vercel a variável <code className="text-texto">CODIGO_RECUPERACAO</code> com 20 ou mais
            caracteres misturados, guarde em lugar seguro e faça o Redeploy.
          </p>
        </Cartao>
      )}
      <Cartao className="mt-6 flex flex-wrap items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">Atividades</h2>
          <p className="mt-1 text-sm text-suave">
            Quem gerou ou trocou a escala, mexeu em eventos, pessoas, fundos, acessos e senhas (últimos 90 dias).
          </p>
        </div>
        <Link href="/configuracoes/atividades" className={classeBotao("secundario")}>
          Ver atividades
        </Link>
      </Cartao>
      <Cartao className="mt-6 flex flex-wrap items-center gap-4 p-5">
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">Cópia de segurança</h2>
          <p className="mt-1 text-sm text-suave">
            Baixa um .zip com uma planilha (CSV) por assunto: pessoas, preferências, indisponibilidades, escalas, eventos…
            Abre no Excel e no Google Planilhas. Tem dados pessoais: guarde em local seguro. Senhas não vão.
          </p>
        </div>
        {/* Link comum (não <Link>): é um arquivo para baixar, não uma página. */}
        <a href="/api/exportar" download className={classeBotao("secundario")}>
          Baixar cópia dos dados
        </a>
      </Cartao>
      <Cartao className="mt-6 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-bold">Bot do WhatsApp</h2>
          <Selo tom={botConfigurado() ? "verde" : "neutro"}>{botConfigurado() ? "Ligado" : "Falta configurar"}</Selo>
        </div>
        <p className="mt-1 text-sm text-suave">
          Os coordenadores mandam <b className="text-texto">escala</b>, <b className="text-texto">mês</b>,{" "}
          <b className="text-texto">avisos</b>, <b className="text-texto">falta Nome</b> ou{" "}
          <b className="text-texto">gerar</b> para o número do bot. Ele só responde a quem tem o WhatsApp
          cadastrado abaixo ({comTelefone === 1 ? "1 coordenador" : `${comTelefone} coordenadores`} hoje).
        </p>
        <ul className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
          {VARIAVEIS_BOT.map((v) => (
            <li key={v} className="flex items-center gap-2">
              <span aria-hidden className={env()[v] ? "text-verde" : "text-suave"}>{env()[v] ? "✓" : "○"}</span>
              <code className={env()[v] ? "text-texto" : "text-suave"}>{v}</code>
              <span className="sr-only">{env()[v] ? "criada" : "falta criar"}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-suave">
          Endereço do webhook para colar na Meta:{" "}
          <code className="break-all text-texto">{env().APP_URL}/api/whatsapp</code>
        </p>
      </Cartao>
      <Cartao className="mt-6 p-5">
        <h2 className="font-bold">Coordenadores</h2>
        <ul className="mt-3">
          {coordenadores.map((c) => (
            <li
              key={c.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-borda py-3 text-sm last:border-0"
            >
              <span className="font-bold">{c.nome}</span>
              <span className="text-suave">@{c.usuario}</span>
              <span className="ml-auto">
                <Selo tom={c.ativo ? "dourado" : "neutro"}>{c.ativo ? PERMISSAO[c.permissao] : "Desativado"}</Selo>
              </span>
            </li>
          ))}
        </ul>
      </Cartao>
      <Cartao className="mt-6 p-5">
        <h2 className="font-bold">Adicionar ou alterar coordenador</h2>
        <p className="mt-1 mb-4 text-sm text-suave">
          Escolha a pessoa, crie o usuário e uma senha e passe para ela. Ela pode trocar a senha depois.
        </p>
        <FormCoordenador
          pessoas={pessoas.filter((p) => p.ativo).map((p) => ({ id: p.id, nome: p.nome }))}
          coordenadores={coordenadores.map((c) => ({
            pessoaId: c.pessoaId,
            usuario: c.usuario,
            permissao: c.permissao,
            telefoneWhatsapp: c.telefoneWhatsapp,
          }))}
        />
      </Cartao>
    </div>
  );
}
