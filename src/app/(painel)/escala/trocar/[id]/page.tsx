import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { dadosDaTroca } from "@/casos-de-uso/escala";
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
  const { escalacao, funcao, titular } = dados;
  const voltar = `/escala?mes=${escalacao.data.slice(0, 7)}&data=${escalacao.data}`;

  return (
    <div className="mx-auto max-w-lg">
      <Link href={voltar} className="text-sm text-suave hover:text-texto">
        ‹ Voltar para a escala
      </Link>
      <div className="mt-4 rounded-3xl border border-borda bg-superficie p-5 shadow-sm lg:p-7">
        <h1 className="text-xl font-bold">
          {titular ? "Trocar" : "Escalar"} {funcao.nome} · {formatarBR(escalacao.data).slice(0, 5)}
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
            funcao={funcao.nome}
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
