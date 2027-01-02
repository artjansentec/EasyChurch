import Link from "next/link";
import { Suspense } from "react";
import { equilibrioNoPeriodo } from "@/casos-de-uso/escala";
import { Cabecalho, Carregando, Cartao, cx, Selo } from "@/components/ui";
import { hojeBrasilia, primeiroDiaDoMes, somarMeses, ultimoDiaDoMes } from "@/domain/datas";
import { exigirLogin } from "@/lib/auth";

// Relatório de equilíbrio: quantas vezes cada pessoa serviu (ou vai servir), por função.
const PERIODOS = {
  mes: { rotulo: "Este mês", meses: [0, 0] },
  passados: { rotulo: "Últimos 3 meses", meses: [-2, 0] },
  proximos: { rotulo: "Próximos 3 meses", meses: [0, 2] },
  ano: { rotulo: "Últimos 12 meses", meses: [-11, 0] },
} as const;
type Periodo = keyof typeof PERIODOS;

export default function PaginaEquilibrio(props: PageProps<"/escala/equilibrio">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Conteudo({ searchParams }: { searchParams: PageProps<"/escala/equilibrio">["searchParams"] }) {
  await exigirLogin();
  const { periodo: pedido } = await searchParams;
  const periodo: Periodo = typeof pedido === "string" && pedido in PERIODOS ? (pedido as Periodo) : "passados";
  const mesAtual = hojeBrasilia().slice(0, 7);
  const [de, ate] = PERIODOS[periodo].meses;
  const inicio = primeiroDiaDoMes(`${somarMeses(mesAtual, de)}-01`);
  const fim = ultimoDiaDoMes(`${somarMeses(mesAtual, ate)}-01`);
  const { grupos, linhas, media } = await equilibrioNoPeriodo(inicio, fim);

  return (
    <>
      <Cabecalho
        titulo="Equilíbrio da escala"
        subtitulo={
          <Link href="/escala" className="hover:text-texto">
            ‹ Escala
          </Link>
        }
      />
      <nav className="mt-4 flex flex-wrap gap-2" aria-label="Período">
        {(Object.keys(PERIODOS) as Periodo[]).map((p) => (
          <Link
            key={p}
            href={`/escala/equilibrio?periodo=${p}`}
            aria-current={p === periodo ? "page" : undefined}
            className={cx(
              "rounded-full border px-3 py-1.5 text-xs font-bold",
              p === periodo ? "border-dourado bg-dourado-claro text-dourado-texto" : "border-borda text-suave",
            )}
          >
            {PERIODOS[p].rotulo}
          </Link>
        ))}
      </nav>
      <p className="mt-3 text-sm text-suave">
        Média de {media.toFixed(1).replace(".", ",")} vezes por pessoa ativa.
        {grupos.some((g) => g.ids.length > 1) && " Ceia e Oferta contam uma vez só."}
      </p>

      <Cartao className="mt-4 overflow-x-auto p-0">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-borda text-left text-xs text-suave">
              <th className="sticky left-0 bg-superficie px-4 py-3">Pessoa</th>
              <th className="px-2 py-3 text-center">Total</th>
              {grupos.map((g) => (
                <th key={g.principal.id} className="px-2 py-3 text-center font-bold" title={g.nome}>
                  <span aria-hidden>{g.principal.emoji}</span>
                  <span className="block text-[10px] font-normal">{g.nome}</span>
                </th>
              ))}
              <th className="px-2 py-3 text-center">Backup</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr key={l.pessoa.id} className={cx("border-b border-borda last:border-0", !l.pessoa.ativo && "opacity-50")}>
                <td className="sticky left-0 bg-superficie px-4 py-2.5">
                  <Link href={`/pessoas/${l.pessoa.id}`} className="font-bold hover:underline">
                    {l.pessoa.apelido || l.pessoa.nome}
                  </Link>
                  {l.destaque === "acima" && (
                    <span className="ml-2">
                      <Selo tom="vermelho">muito escalado</Selo>
                    </span>
                  )}
                  {l.destaque === "abaixo" && (
                    <span className="ml-2">
                      <Selo>pouco escalado</Selo>
                    </span>
                  )}
                  {!l.pessoa.ativo && <span className="ml-2 text-xs text-suave">(inativo)</span>}
                </td>
                <td className="px-2 py-2.5 text-center text-base font-bold">{l.total}</td>
                {grupos.map((g) => (
                  <td key={g.principal.id} className="px-2 py-2.5 text-center">
                    {l.porFuncao[g.principal.id] ?? <span className="text-suave">·</span>}
                  </td>
                ))}
                <td className="px-2 py-2.5 text-center text-suave">{l.backups || "·"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Cartao>
    </>
  );
}
