import Link from "next/link";
import { FormPessoa } from "@/components/pessoas/form-pessoa";

// Cadastro rápido: depois de salvar, abre a tela da pessoa para marcar as preferências.
export default function NovaPessoa() {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/pessoas" className="text-sm text-suave hover:text-texto">
        ‹ Pessoas
      </Link>
      <h1 className="mt-2 font-titulo text-[28px] font-bold">Nova pessoa</h1>
      <p className="mb-6 text-sm text-suave">Depois de cadastrar, marque as preferências por função.</p>
      <FormPessoa inicial={{ nome: "", apelido: "", telefone: "", email: "", ativo: true }} />
    </div>
  );
}
