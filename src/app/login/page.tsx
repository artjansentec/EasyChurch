import { Suspense } from "react";
import { FormLogin } from "./form-login";

// Figma: "01 Login".
export default function Login(props: PageProps<"/login">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-6 pt-[18vh] pb-10">
      <div className="flex flex-col items-center text-center">
        <span className="flex size-[72px] items-center justify-center rounded-3xl bg-dourado-claro font-titulo text-[28px] font-bold text-dourado-texto">
          EC
        </span>
        <h1 className="mt-6 font-titulo text-3xl font-bold">EasyChurch</h1>
        <p className="mt-1 text-sm text-suave">Igreja de Cristo</p>
      </div>

      <section className="mt-16">
        <h2 className="text-xl font-bold">Entrar</h2>
        <p className="mt-1 text-sm text-suave">Receba um link de acesso no seu e-mail.</p>
        <Suspense>
          <AvisoLinkInvalido searchParams={props.searchParams} />
        </Suspense>
        <FormLogin />
      </section>

      <p className="mt-auto pt-10 text-center text-xs text-suave">Somente coordenadores autorizados</p>
    </main>
  );
}

async function AvisoLinkInvalido({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { erro } = await searchParams;
  if (erro !== "link") return null;
  return <p className="mt-4 rounded-xl bg-vermelho-claro p-3 text-sm text-vermelho">O link é inválido ou venceu. Peça um novo.</p>;
}
