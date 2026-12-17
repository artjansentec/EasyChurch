import { Suspense } from "react";
import { sairAction } from "@/actions/auth";
import { escalaDoDomingo } from "@/casos-de-uso/escala";
import { formatarBR } from "@/domain/datas";
import { exigirLogin } from "@/lib/auth";

// Tela provisória: só prova que login, banco e escala funcionam.
// Será substituída pelo desenho definitivo.
export default function Inicio() {
  return (
    <main className="mx-auto w-full max-w-2xl p-6">
      <h1 className="text-2xl font-bold">EasyChurch</h1>
      <Suspense fallback={<p className="mt-4">Carregando…</p>}>
        <Painel />
      </Suspense>
    </main>
  );
}

async function Painel() {
  const usuario = await exigirLogin();
  const escala = await escalaDoDomingo();
  return (
    <>
      <p className="mt-2 text-sm">
        Olá, {usuario.nome} ({usuario.permissao}).
      </p>
      <form action={sairAction}>
        <button className="text-sm underline">Sair</button>
      </form>
      <h2 className="mt-6 font-semibold">Próximo domingo: {formatarBR(escala.data)}</h2>
      {escala.texto ? (
        <pre className="mt-2 whitespace-pre-wrap rounded border p-4 text-sm">{escala.texto}</pre>
      ) : (
        <p className="mt-2">Sem culto neste domingo.</p>
      )}
    </>
  );
}
