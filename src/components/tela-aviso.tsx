import type { ReactNode } from "react";
import { Cruz } from "./marca";

/** Tela simples de aviso (página não encontrada, erro): cruz, título, texto e ações. */
export function TelaAviso({ titulo, texto, children }: { titulo: string; texto: ReactNode; children?: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-[70dvh] w-full max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-3xl bg-noite">
        <Cruz />
      </span>
      <h1 className="mt-6 font-titulo text-2xl font-bold">{titulo}</h1>
      <p className="mt-2 text-sm text-suave">{texto}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </main>
  );
}
