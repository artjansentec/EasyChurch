/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { cx } from "./ui";

/** Cruz dourada do Figma, montada com as duas barras originais. */
export function Cruz({ className }: { className?: string }) {
  return (
    <span className={cx("relative inline-block size-[22px] shrink-0", className)} aria-hidden>
      <img src="/marca/cruz-vertical.svg" alt="" width={5.28} height={22} className="absolute top-0 left-[8.36px]" />
      <img src="/marca/cruz-horizontal.svg" alt="" width={22} height={5.28} className="absolute top-[5.5px] left-0" />
    </span>
  );
}

/** Cruz escura no quadrado dourado, para o menu. */
function Emblema() {
  return (
    <span aria-hidden className="grid size-[38px] shrink-0 place-items-center rounded-[11px] bg-dourado text-no-dourado">
      <svg width="16" height="22" viewBox="0 0 16 22" fill="currentColor">
        <path d="M6.3 0h3.4v6H16v3.4H9.7V22H6.3V9.4H0V6h6.3z" />
      </svg>
    </span>
  );
}

/** Logo do menu. Tocar nela volta para a Escala. */
/** `recolhivel`: no menu lateral, o nome some quando o menu está recolhido. */
export function Marca({ compacta = false, recolhivel = false }: { compacta?: boolean; recolhivel?: boolean }) {
  return (
    <Link href="/escala" aria-label="EasyChurch: voltar para a Escala" className="flex min-w-0 items-center gap-3 rounded-xl px-1 hover:opacity-80">
      <Emblema />
      <div className={recolhivel ? "min-w-0 recolhido:hidden" : undefined}>
        <p className="font-titulo text-lg leading-tight font-extrabold tracking-tight">EasyChurch</p>
        {!compacta && <p className="text-xs text-suave">Igreja de Cristo</p>}
      </div>
    </Link>
  );
}
