import { connection } from "next/server";
import { Suspense } from "react";
import { classeBotao } from "@/components/ui";
import { googleConfigurado } from "@/integracoes/google/oauth";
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
        <Suspense>
          <AvisoLinkInvalido searchParams={props.searchParams} />
          <Opcoes />
        </Suspense>
      </section>

      <p className="mt-auto pt-10 text-center text-xs text-suave">Somente coordenadores autorizados</p>
    </main>
  );
}

const ERROS: Record<string, string> = {
  link: "O link é inválido ou venceu. Peça um novo.",
  "nao-coordenador": "Esta conta Google não é de um coordenador. Peça acesso a um administrador.",
  google: "Não deu para entrar com o Google. Tente de novo.",
  "google-off": "O login com Google ainda não foi configurado.",
};

async function AvisoLinkInvalido({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { erro } = await searchParams;
  const texto = typeof erro === "string" ? ERROS[erro] : undefined;
  if (!texto) return null;
  return <p className="mt-4 rounded-xl bg-vermelho-claro p-3 text-sm text-vermelho">{texto}</p>;
}

/** Com o Google configurado, o login principal é "Entrar com Google"; o link por e-mail fica como opção. */
async function Opcoes() {
  await connection(); // lido em tempo de execução (variáveis da Vercel), não no build
  if (!googleConfigurado()) {
    return (
      <>
        <p className="mt-1 text-sm text-suave">Receba um link de acesso no seu e-mail.</p>
        <FormLogin />
      </>
    );
  }
  return (
    <>
      <p className="mt-1 text-sm text-suave">Use a sua conta Google de coordenador.</p>
      <a href="/api/auth/google?modo=entrar" className={classeBotao("primario", "mt-6 w-full gap-3 py-3.5")}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-5 rounded-full bg-white p-0.5">
          <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
          <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z" />
          <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z" />
        </svg>
        Entrar com Google
      </a>
      <details className="mt-6 text-sm">
        <summary className="cursor-pointer text-suave">Prefiro receber um link por e-mail</summary>
        <FormLogin />
      </details>
    </>
  );
}
