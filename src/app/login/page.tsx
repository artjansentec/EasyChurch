import { FormLogin } from "./form-login";

// Figma: "01 Login". Login simples: usuário e senha.
export default function Login() {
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
        <p className="mt-1 text-sm text-suave">Use o usuário e a senha que o administrador passou para você.</p>
        <FormLogin />
      </section>

      <p className="mt-auto pt-10 text-center text-xs text-suave">Somente coordenadores autorizados</p>
    </main>
  );
}
