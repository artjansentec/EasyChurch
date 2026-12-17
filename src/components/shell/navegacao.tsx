"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "../ui";

export const ITENS = [
  { href: "/escala", rotulo: "Escala", icone: "📋" },
  { href: "/pessoas", rotulo: "Pessoas", icone: "👥" },
  { href: "/agenda", rotulo: "Agenda", icone: "📅" },
  { href: "/avisos", rotulo: "Avisos", icone: "📣" },
  { href: "/configuracoes", rotulo: "Configurações", icone: "⚙️", soComputador: true },
] as const;

function ativo(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/** Menu lateral (computador). */
export function MenuLateral() {
  const pathname = usePathname();
  return (
    <nav className="mt-10 flex flex-col gap-1.5">
      {ITENS.map((i) => {
        const sel = ativo(pathname, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cx(
              "relative flex items-center gap-3 rounded-xl px-4 py-2.5 text-[15px]",
              sel ? "bg-dourado-claro font-bold text-dourado-texto" : "hover:bg-fundo",
            )}
          >
            {sel && <span className="absolute top-2 bottom-2 -left-3 w-1 rounded-full bg-dourado" />}
            <span className={cx("size-2.5 rounded-full", sel ? "bg-dourado" : "bg-borda")} />
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

/** Menu inferior (celular). */
export function MenuInferior() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 grid h-[72px] grid-cols-4 border-t border-borda bg-superficie pb-[env(safe-area-inset-bottom)] lg:hidden">
      {ITENS.filter((i) => !("soComputador" in i)).map((i) => {
        const sel = ativo(pathname, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            className={cx(
              "flex flex-col items-center justify-center gap-1 text-xs",
              sel ? "font-bold text-dourado-texto" : "text-suave",
            )}
          >
            <span className={cx("text-lg", !sel && "opacity-60 grayscale")}>{i.icone}</span>
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
