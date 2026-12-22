import Link from "next/link";
import { Suspense } from "react";
import { FormPessoa } from "@/components/pessoas/form-pessoa";
import { Carregando } from "@/components/ui";
import { listarFuncoes } from "@/db/repos/contexto";
import { agruparFuncoes } from "@/domain/escala/juntas";
import { exigirLogin, temPermissao } from "@/lib/auth";

// Cadastro completo (contato + preferências). Depois de salvar, volta para a lista de pessoas.
export default function NovaPessoa() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/pessoas" className="text-sm text-suave hover:text-texto">
        ‹ Pessoas
      </Link>
      <h1 className="mt-2 font-titulo text-[28px] font-bold">Nova pessoa</h1>
      <p className="mb-6 text-sm text-suave">Preencha o contato e marque as preferências por função.</p>
      <Suspense fallback={<Carregando />}>
        <Formulario />
      </Suspense>
    </div>
  );
}

async function Formulario() {
  if (!temPermissao(await exigirLogin(), "escala")) {
    return <p className="text-sm text-suave">Você não tem permissão para cadastrar pessoas.</p>;
  }
  const grupos = agruparFuncoes(await listarFuncoes()).map((g) => ({ ids: g.ids, nome: g.nome }));
  return <FormPessoa grupos={grupos} inicial={{ nome: "", apelido: "", telefone: "", email: "", ativo: true, aniversario: "" }} />;
}
