import Link from "next/link";
import { Suspense } from "react";
import { listarFuncoes } from "@/db/repos/contexto";
import { listarPessoasComResumo } from "@/db/repos/pessoas";
import { CelulaPreferencia, ESTILO, ROTULO } from "@/components/pessoas/preferencia";
import { Avatar, BotaoLink, Cabecalho, Carregando, Cartao, cx, Vazio } from "@/components/ui";
import { hojeBrasilia, somarDias } from "@/domain/datas";
import { agruparFuncoes } from "@/domain/escala/juntas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Figma: "04 Pessoas" (celular) e "Desktop · Pessoas" (matriz de preferências).
export default function PaginaPessoas(props: PageProps<"/pessoas">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
    </Suspense>
  );
}

const ABREVIADO: Record<string, string> = { "escola-dominical": "Esc. Dominical", ceia: "Ceia e Oferta" };

async function Conteudo({ searchParams }: { searchParams: PageProps<"/pessoas">["searchParams"] }) {
  const usuario = await exigirLogin();
  const { busca } = await searchParams;
  const termo = typeof busca === "string" ? busca.trim().slice(0, 50) : "";
  const hoje = hojeBrasilia();
  const [todasFuncoes, pessoas] = await Promise.all([
    listarFuncoes(),
    listarPessoasComResumo(somarDias(hoje, -60), hoje, termo || undefined),
  ]);
  // Ceia e Oferta aparecem numa coluna só: quem faz uma faz a outra.
  const grupos = agruparFuncoes(todasFuncoes);
  const ativas = pessoas.filter((p) => p.ativo).length;
  const podeEditar = temPermissao(usuario, "escala");

  return (
    <>
      <Cabecalho
        titulo="Pessoas"
        subtitulo={
          <>
            {ativas} {ativas === 1 ? "ativa" : "ativas"}
            <span className="hidden lg:inline"> · clique numa célula para mudar a preferência</span>
          </>
        }
        acoes={podeEditar && <BotaoLink href="/pessoas/nova">+ Nova pessoa</BotaoLink>}
      />

      <div className="mt-6 flex items-center justify-between gap-4">
        <form className="w-full lg:max-w-sm">
          <input
            name="busca"
            defaultValue={termo}
            placeholder="Buscar pessoa…"
            className="w-full rounded-xl border border-borda bg-superficie px-4 py-3 text-sm outline-none focus:border-dourado"
          />
        </form>
        <div className="hidden gap-2 lg:flex">
          {(["gosta", "pode", "nunca"] as const).map((n) => (
            <span key={n} className={cx("rounded-full px-3 py-1 text-xs font-bold", ESTILO[n])}>
              {ROTULO[n]}
            </span>
          ))}
        </div>
      </div>

      {pessoas.length === 0 ? (
        <div className="mt-6">
          <Vazio>{termo ? "Ninguém encontrado." : "Nenhuma pessoa cadastrada ainda."}</Vazio>
        </div>
      ) : (
        <>
          {/* Celular: lista */}
          <ul className="mt-5 flex flex-col gap-3 lg:hidden">
            {pessoas.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/pessoas/${p.id}`}
                  className={cx(
                    "flex items-center gap-3 rounded-2xl border border-borda bg-superficie px-4 py-3",
                    !p.ativo && "opacity-50",
                  )}
                >
                  <Avatar nome={p.nome} />
                  <div className="min-w-0">
                    <p className="font-bold">{p.apelido || p.nome}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {grupos
                        .filter((g) => p.preferencias[g.principal.id] === "gosta")
                        .map((g) => (
                          <span key={g.principal.id} className="rounded-full bg-dourado-claro px-2 py-0.5 text-[11px] font-bold text-dourado-texto">
                            {g.nome}
                          </span>
                        ))}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {/* Computador: matriz */}
          <Cartao className="mt-5 hidden overflow-x-auto lg:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-borda text-left text-[11px] font-bold tracking-wide text-suave uppercase">
                  <th className="px-6 py-4">Nome</th>
                  {grupos.map((g) => (
                    <th key={g.principal.id} className="px-2 py-4 text-center">
                      {ABREVIADO[g.principal.slug] ?? g.nome}
                    </th>
                  ))}
                  <th className="px-6 py-4 text-right">Últimos 60 dias</th>
                </tr>
              </thead>
              <tbody>
                {pessoas.map((p) => (
                  <tr key={p.id} className={cx("border-b border-borda last:border-0", !p.ativo && "opacity-50")}>
                    <td className="px-6 py-3">
                      <Link href={`/pessoas/${p.id}`} className="flex items-center gap-3 font-bold hover:underline">
                        <Avatar nome={p.nome} />
                        {p.apelido || p.nome}
                      </Link>
                    </td>
                    {grupos.map((g) => (
                      <td key={g.principal.id} className="px-2 py-3 text-center">
                        {podeEditar ? (
                          <CelulaPreferencia
                            pessoaId={p.id}
                            funcaoIds={g.ids}
                            funcao={g.nome}
                            nivel={p.preferencias[g.principal.id] ?? "nunca"}
                          />
                        ) : (
                          <span className={cx("inline-block w-16 rounded-full py-1 text-xs font-bold", ESTILO[p.preferencias[g.principal.id] ?? "nunca"])}>
                            {ROTULO[p.preferencias[g.principal.id] ?? "nunca"]}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="px-6 py-3 text-right text-suave">
                      {p.vezesRecentes} {p.vezesRecentes === 1 ? "vez" : "vezes"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Cartao>
        </>
      )}

      {podeEditar && (
        <Link
          href="/pessoas/nova"
          aria-label="Nova pessoa"
          className="fixed right-5 bottom-[92px] z-10 flex size-14 items-center justify-center rounded-full bg-dourado text-3xl text-no-dourado shadow-lg lg:hidden dark:text-noite"
        >
          +
        </Link>
      )}
    </>
  );
}
