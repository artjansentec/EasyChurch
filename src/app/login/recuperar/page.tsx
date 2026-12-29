import Link from "next/link";
import { FormRecuperar } from "./form-recuperar";

// Esqueci a senha. Pública (o proxy deixa passar tudo que começa com /login).
export default function Recuperar() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col px-6 pt-[12vh] pb-10">
      <Link href="/login" className="text-sm text-suave">
        ‹ Voltar para o login
      </Link>
      <h1 className="mt-6 font-titulo text-3xl font-bold">Esqueci a senha</h1>

      <div className="mt-4 flex flex-col gap-3 text-sm text-suave">
        <p>
          <b className="text-texto">Coordenador:</b> peça ao administrador um <b className="text-texto">link de acesso</b>.
          Pelo link você cria uma senha nova e já entra.
        </p>
        <p>
          <b className="text-texto">Administrador:</b> use o <b className="text-texto">código de recuperação</b>. Ele fica
          nas variáveis da Vercel do site: <code className="text-texto">CODIGO_RECUPERACAO</code> ou, se ela não existir,{" "}
          <code className="text-texto">ADMIN_SENHA</code>.
        </p>
      </div>

      <FormRecuperar />

      <p className="mt-auto pt-10 text-center text-xs text-suave">5 tentativas erradas bloqueiam por 15 minutos.</p>
    </main>
  );
}
