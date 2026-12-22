import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { listarFuncoes } from "@/db/repos/contexto";
import { buscarPessoa } from "@/db/repos/pessoas";
import { FormPessoa } from "@/components/pessoas/form-pessoa";
import { Indisponibilidades } from "@/components/pessoas/indisponibilidades";
import { SeletorPreferencia } from "@/components/pessoas/preferencia";
import { Carregando } from "@/components/ui";
import { hojeBrasilia } from "@/domain/datas";
import { agruparFuncoes } from "@/domain/escala/juntas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Figma: "05 Cadastro de pessoa".
export default function PaginaPessoa(props: PageProps<"/pessoas/[id]">) {
  return (
    <Suspense fallback={<Carregando />}>
      <Conteudo params={props.params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: PageProps<"/pessoas/[id]">["params"] }) {
  const usuario = await exigirLogin();
  const id = Number((await params).id);
  const [pessoa, funcoes] = await Promise.all([
    Number.isInteger(id) && id > 0 ? buscarPessoa(id) : undefined,
    listarFuncoes(),
  ]);
  if (!pessoa) notFound();
  const podeEditar = temPermissao(usuario, "escala");
  const nivel = (funcaoId: number) => pessoa.preferencias.find((p) => p.funcaoId === funcaoId)?.nivel ?? "nunca";

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/pessoas" className="text-sm text-suave hover:text-texto">
        ‹ Pessoas
      </Link>
      <h1 className="mt-2 font-titulo text-[28px] font-bold">{pessoa.apelido || pessoa.nome}</h1>

      <section className="mt-6">
        <h2 className="text-[15px] font-bold">Preferências por função</h2>
        <p className="text-xs text-suave">{podeEditar ? "Toque para mudar." : "Somente leitura."}</p>
        <div className="mt-3 flex flex-col gap-2">
          {agruparFuncoes(funcoes).map((g) =>
            podeEditar ? (
              <SeletorPreferencia
                key={g.principal.id}
                pessoaId={pessoa.id}
                funcaoIds={g.ids}
                funcao={g.nome}
                nivel={nivel(g.principal.id)}
              />
            ) : (
              <div key={g.principal.id} className="flex justify-between rounded-2xl border border-borda bg-superficie px-4 py-3 text-sm">
                <span className="font-bold">{g.nome}</span>
                <span className="text-suave capitalize">{nivel(g.principal.id)}</span>
              </div>
            ),
          )}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-[15px] font-bold">Datas indisponíveis</h2>
        <Indisponibilidades
          pessoaId={pessoa.id}
          hoje={hojeBrasilia()}
          itens={pessoa.indisponibilidades.map((i) => ({ id: i.id, inicio: i.inicio, fim: i.fim }))}
        />
      </section>

      <section className="mt-6">
        <h2 className="mb-3 text-[15px] font-bold">Contato</h2>
        <FormPessoa
          key={pessoa.id}
          inicial={{
            id: pessoa.id,
            nome: pessoa.nome,
            apelido: pessoa.apelido,
            telefone: pessoa.telefone ?? "",
            email: pessoa.email ?? "",
            ativo: pessoa.ativo,
            aniversario: pessoa.aniversario ?? "",
          }}
        />
      </section>
    </div>
  );
}
