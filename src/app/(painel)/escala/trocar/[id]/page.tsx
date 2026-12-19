import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dadosDaTroca, FUNCOES_COM_VISITANTE } from "@/casos-de-uso/escala";
import { Carregando } from "@/components/ui";
import { formatarBR } from "@/domain/datas";
import { exigirLogin, temPermissao } from "@/lib/auth";
import { FormTroca } from "./form-troca";

// Figma: "03 Trocar pessoa".
export default function PaginaTroca(props: PageProps<"/escala/trocar/[id]">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={props.params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: PageProps<"/escala/trocar/[id]">["params"] }) {
  const usuario = await exigirLogin();
  const id = Number((await params).id);
  const dados = Number.isInteger(id) && id > 0 ? await dadosDaTroca(id) : null;
  if (!dados) notFound();
  const { escalacao, titular } = dados;
  const nomeFuncao = dados.nomeFuncao ?? dados.funcao.nome;
  const voltar = `/escala?mes=${escalacao.data.slice(0, 7)}&data=${escalacao.data}`;

  return (
    <div className="mx-auto max-w-lg">
      {/* Celular: gaveta que sobe de baixo sobre um fundo escurecido (como no Figma). */}
      <Link href={voltar} aria-label="Fechar" className="fixed inset-0 z-30 bg-noite/50 lg:hidden" />
      <Link href={voltar} className="hidden text-sm text-suave hover:text-texto lg:inline">
        ‹ Voltar para a escala
      </Link>
      <div className="fixed inset-x-0 bottom-0 z-40 max-h-[88dvh] overflow-y-auto rounded-t-3xl border-t border-borda bg-superficie p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl lg:static lg:mt-4 lg:max-h-none lg:rounded-3xl lg:border lg:p-7 lg:shadow-sm">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-borda lg:hidden" />
        <h1 className="text-xl font-bold">
          {titular ? "Trocar" : "Escalar"} {nomeFuncao} · {formatarBR(escalacao.data).slice(0, 5)}
        </h1>
        <p className="mt-1 text-sm text-suave">
          {titular ? `${titular} avisou que não pode.` : "Esta vaga ainda está sem ninguém."}
        </p>
        {dados.passou || !temPermissao(usuario, "escala") ? (
          <p className="mt-6 text-sm text-suave">
            {dados.passou ? "Este domingo já passou." : "Você não tem permissão para mudar a escala."}
          </p>
        ) : (
          <FormTroca
            escalacaoId={escalacao.id!}
            temTitular={titular !== null}
            funcao={nomeFuncao}
            aceitaVisitante={FUNCOES_COM_VISITANTE.includes(dados.funcao.slug)}
            semanas={dados.janelaSemanas}
            previsto={dados.previsto}
            outras={dados.outras}
            voltar={voltar}
          />
        )}
      </div>
    </div>
  );
}
