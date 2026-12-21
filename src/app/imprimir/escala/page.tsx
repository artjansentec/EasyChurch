import Link from "next/link";
import { Suspense } from "react";
import { IGREJA } from "@/config/igreja";
import { listarFuncoes } from "@/db/repos/contexto";
import { domingosComCulto, escaladosComFuncao } from "@/db/repos/escala";
import { primeiroDiaDoMes, ultimoDiaDoMes, mesPorExtenso, hojeBrasilia } from "@/domain/datas";
import { agruparFuncoes } from "@/domain/escala/juntas";
import { juntarNomes } from "@/domain/mensagem/escala";
import { exigirLogin } from "@/lib/auth";
import { BotaoImprimir } from "./botao";

// Escala do mês para imprimir (mural da igreja): uma tabela domingo × função, sem menus.
// Cores fixas (claro), mesmo com o site no modo escuro, para sair bem no papel.
export default function ImprimirEscala(props: PageProps<"/imprimir/escala">) {
  return (
    <Suspense fallback={null}>
      <Tabela searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Tabela({ searchParams }: { searchParams: PageProps<"/imprimir/escala">["searchParams"] }) {
  await exigirLogin();
  const { mes: pedido } = await searchParams;
  const mes = typeof pedido === "string" && /^\d{4}-\d{2}$/.test(pedido) ? pedido : hojeBrasilia().slice(0, 7);
  const inicio = primeiroDiaDoMes(`${mes}-01`);
  const fim = ultimoDiaDoMes(inicio);
  const [funcoes, datas, escalados] = await Promise.all([
    listarFuncoes(),
    domingosComCulto(inicio, fim),
    escaladosComFuncao(inicio, fim),
  ]);
  const grupos = agruparFuncoes(funcoes);
  const nomes = (data: string, ids: number[]) => {
    const vistos = new Set<number>();
    const lista: string[] = [];
    for (const e of escalados) {
      if (e.data !== data || e.pessoaId === null || !ids.includes(e.funcaoId) || vistos.has(e.pessoaId)) continue;
      vistos.add(e.pessoaId);
      lista.push(e.apelido || e.nome);
    }
    return lista.length ? juntarNomes(lista) : "—";
  };

  return (
    <main className="min-h-dvh bg-white p-6 text-[#1f2433] print:p-0 [&_*]:print:shadow-none">
      <style>{"@page { size: A4 portrait; margin: 12mm; } html, body { background: #fff !important; }"}</style>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/escala?mes=${mes}`} className="text-sm text-[#6b7280]">
          ‹ Voltar para a Escala
        </Link>
        <BotaoImprimir />
      </div>
      <header className="flex items-end justify-between border-b-2 border-[#b8913a] pb-3">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-[#b8913a] uppercase">Escala de domingo</p>
          <h1 className="font-titulo text-3xl font-bold">{mesPorExtenso(inicio).replace(/^./, (c) => c.toUpperCase())}</h1>
        </div>
        <p className="text-sm font-bold">{IGREJA.nome}</p>
      </header>
      {datas.length === 0 ? (
        <p className="mt-6 text-sm">Nenhum culto neste mês.</p>
      ) : (
        <table className="mt-4 w-full border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="w-20 border-b border-[#d9d4c7] py-2 text-left">Domingo</th>
              {grupos.map((g) => (
                <th key={g.principal.id} className="border-b border-[#d9d4c7] px-1.5 py-2 text-left font-bold">
                  <span aria-hidden>{g.principal.emoji}</span> {g.nome}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {datas.map((d) => (
              <tr key={d} className="break-inside-avoid odd:bg-[#f7f5f0] print:odd:bg-[#f7f5f0]">
                <td className="py-2.5 font-bold">
                  {d.slice(8, 10)}/{d.slice(5, 7)}
                </td>
                {grupos.map((g) => (
                  <td key={g.principal.id} className="px-1.5 py-2.5 align-top">
                    {nomes(d, g.ids)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="mt-4 text-[11px] text-[#6b7280]">
        Culto às {IGREJA.horarioCulto}. Não pode ir? Avise o coordenador o quanto antes.
      </p>
    </main>
  );
}
