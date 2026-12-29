import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { donoDoLink } from "@/casos-de-uso/login";
import { Carregando } from "@/components/ui";
import { VALIDADE_HORAS } from "@/lib/link-acesso";
import { FormLink } from "./form-link";

// Link de acesso que o administrador gerou. Pública (o proxy deixa passar tudo que começa com /login).
// Abrir a página não gasta o link (a prévia do WhatsApp também abre): só gasta ao criar a senha.
export const metadata: Metadata = {
  title: "Link de acesso · EasyChurch",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function PaginaLink(props: PageProps<"/login/link/[token]">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-6 pt-[12vh] pb-10">
      <Suspense fallback={<Carregando />}>
        <Conteudo params={props.params} />
      </Suspense>
    </main>
  );
}

async function Conteudo({ params }: { params: PageProps<"/login/link/[token]">["params"] }) {
  const { token } = await params;
  const dono = await donoDoLink(token);
  if (!dono) {
    return (
      <>
        <h1 className="font-titulo text-3xl font-bold">Link de acesso</h1>
        <p role="alert" className="mt-4 text-sm text-suave">
          Este link não vale mais: já foi usado, passou de {VALIDADE_HORAS} horas ou o administrador gerou outro. Peça um
          novo ao administrador.
        </p>
        <Link href="/login" className="mt-6 text-sm font-bold text-dourado-texto">
          Ir para o login
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="font-titulo text-3xl font-bold">Olá, {dono.nome.split(" ")[0]}!</h1>
      <p className="mt-3 text-sm text-suave">
        Crie uma senha nova para entrar. Seu usuário é <b className="text-texto">@{dono.usuario}</b>: guarde junto com a
        senha para os próximos acessos.
      </p>
      <FormLink token={token} usuario={dono.usuario} />
      <p className="mt-auto pt-10 text-center text-xs text-suave">Este link vale uma vez só. Não passe para ninguém.</p>
    </>
  );
}
