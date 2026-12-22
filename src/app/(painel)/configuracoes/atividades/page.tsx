import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Cabecalho, Carregando, Cartao, cx, Selo } from "@/components/ui";
import { listarAtividades } from "@/db/repos/atividades";
import { DIAS_ATIVIDADES, ehTipoAtividade, TIPOS_ATIVIDADE, type TipoAtividade } from "@/lib/atividades";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Registro de atividades (só administrador): quem fez o quê nos últimos 90 dias.
export default function PaginaAtividades(props: PageProps<"/configuracoes/atividades">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
    </Suspense>
  );
}

const quandoBR = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

async function Conteudo({ searchParams }: { searchParams: PageProps<"/configuracoes/atividades">["searchParams"] }) {
  const usuario = await exigirLogin();
  if (!temPermissao(usuario, "admin")) notFound();
  const { tipo: pedido } = await searchParams;
  const tipo = ehTipoAtividade(pedido) ? pedido : undefined;
  const lista = await listarAtividades(tipo);
  const filtro = (t: TipoAtividade | undefined, rotulo: string) => (
    <Link
      key={t ?? "todos"}
      href={t ? `/configuracoes/atividades?tipo=${t}` : "/configuracoes/atividades"}
      aria-current={t === tipo ? "page" : undefined}
      className={cx(
        "rounded-full border px-3 py-1.5 text-xs font-bold",
        t === tipo ? "border-dourado bg-dourado-claro text-dourado-texto" : "border-borda text-suave",
      )}
    >
      {rotulo}
    </Link>
  );

  return (
    <div className="max-w-4xl">
      <Cabecalho
        titulo="Atividades"
        subtitulo={
          <Link href="/configuracoes" className="hover:text-texto">
            ‹ Configurações · quem fez o quê nos últimos {DIAS_ATIVIDADES} dias
          </Link>
        }
      />
      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Filtrar por assunto">
        {filtro(undefined, "Tudo")}
        {(Object.keys(TIPOS_ATIVIDADE) as TipoAtividade[]).map((t) => filtro(t, TIPOS_ATIVIDADE[t]))}
      </nav>
      <Cartao className="mt-4 p-0">
        {lista.length === 0 ? (
          <p className="p-5 text-sm text-suave">Nada registrado{tipo ? " neste assunto" : ""} ainda.</p>
        ) : (
          <ul>
            {lista.map((a) => (
              <li key={a.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-borda px-5 py-3 text-sm last:border-0">
                <span className="w-24 shrink-0 text-xs text-suave tabular-nums">{quandoBR.format(a.quando).replace(",", "")}</span>
                <span className="font-bold">{a.quem}</span>
                <span className="min-w-0 flex-1">{a.acao}</span>
                {!tipo && <Selo>{ehTipoAtividade(a.tipo) ? TIPOS_ATIVIDADE[a.tipo] : a.tipo}</Selo>}
              </li>
            ))}
          </ul>
        )}
      </Cartao>
      {lista.length >= 300 && <p className="mt-2 text-xs text-suave">Mostrando as 300 mais recentes. Use o filtro para ver mais.</p>}
    </div>
  );
}
