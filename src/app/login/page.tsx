import { Suspense } from "react";
import { FormLogin } from "./form-login";

// Tela provisória de login (link mágico).
export default function Login(props: PageProps<"/login">) {
  return (
    <main className="mx-auto w-full max-w-sm p-6">
      <h1 className="text-2xl font-bold">EasyChurch</h1>
      <p className="mt-2 text-sm">Entre com o e-mail de coordenador. Enviaremos um link de acesso.</p>
      <Suspense>
        <AvisoLinkInvalido searchParams={props.searchParams} />
      </Suspense>
      <FormLogin />
    </main>
  );
}

async function AvisoLinkInvalido({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { erro } = await searchParams;
  if (erro !== "link") return null;
  return <p className="mt-4 text-sm text-red-700">O link é inválido ou venceu. Peça um novo.</p>;
}
