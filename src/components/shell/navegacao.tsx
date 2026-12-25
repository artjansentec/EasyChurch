"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconeAgenda, IconeAvisos, IconeConfiguracoes, IconeEscala, IconePessoas } from "../icones";
import { cx } from "../ui";

export const ITENS = [
  { href: "/escala", rotulo: "Escala", icone: IconeEscala },
  { href: "/pessoas", rotulo: "Pessoas", icone: IconePessoas },
  { href: "/agenda", rotulo: "Agenda", icone: IconeAgenda },
  { href: "/avisos", rotulo: "Avisos", icone: IconeAvisos },
  { href: "/configuracoes", rotulo: "Configurações", icone: IconeConfiguracoes, soComputador: true },
] as const;

function ativo(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/** Menu lateral (computador). */
export function MenuLateral() {
  const pathname = usePathname();
  return (
    <nav className="mt-8 flex flex-col gap-1">
      {ITENS.map((i) => {
        const sel = ativo(pathname, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={sel ? "page" : undefined}
            title={i.rotulo}
            className={cx(
              "flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-[15px] font-bold transition recolhido:justify-center recolhido:px-0",
              sel ? "bg-dourado text-no-dourado" : "text-texto/85 hover:bg-fundo hover:text-texto",
            )}
          >
            <i.icone className="size-[21px]" />
            <span className="recolhido:sr-only">{i.rotulo}</span>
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
            aria-current={sel ? "page" : undefined}
            className={cx(
              "flex flex-col items-center justify-center gap-1 text-xs",
              sel ? "font-bold text-dourado-texto" : "text-suave",
            )}
          >
            <i.icone className="size-6" />
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}
