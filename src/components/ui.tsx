import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Peças visuais básicas do Figma. Tudo usa os tokens de globals.css.

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variante = "primario" | "secundario" | "suave";

const VARIANTES: Record<Variante, string> = {
  primario: "bg-dourado text-no-dourado hover:bg-dourado-forte",
  secundario: "bg-superficie text-texto border border-borda hover:bg-fundo",
  suave: "bg-dourado-claro text-dourado-texto hover:brightness-97",
};

export function classeBotao(variante: Variante = "primario", extra?: string) {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-center text-sm font-bold transition disabled:opacity-50",
    VARIANTES[variante],
    extra,
  );
}

export function Botao({ variante = "primario", className, ...p }: ComponentProps<"button"> & { variante?: Variante }) {
  return <button {...p} className={classeBotao(variante, className)} />;
}

export function BotaoLink({
  variante = "primario",
  className,
  ...p
}: ComponentProps<typeof Link> & { variante?: Variante }) {
  return <Link {...p} className={classeBotao(variante, className)} />;
}

export function Cartao({ className, ...p }: ComponentProps<"div">) {
  return <div {...p} className={cx("rounded-2xl border border-borda bg-superficie", className)} />;
}

type Tom = "verde" | "dourado" | "vermelho" | "neutro";
const TONS: Record<Tom, string> = {
  verde: "bg-verde-claro text-verde",
  dourado: "bg-dourado-claro text-dourado-texto",
  vermelho: "bg-vermelho-claro text-vermelho",
  neutro: "bg-fundo text-suave",
};

export function Selo({ tom = "neutro", children }: { tom?: Tom; children: ReactNode }) {
  return (
    <span className={cx("inline-block rounded-full px-2.5 py-0.5 text-xs font-bold", TONS[tom])}>{children}</span>
  );
}

/** Título da página + subtítulo + ações (no celular as ações descem). */
export function Cabecalho({
  titulo,
  subtitulo,
  acoes,
}: {
  titulo: ReactNode;
  subtitulo?: ReactNode;
  acoes?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex items-end justify-between gap-4 lg:block">
        <h1 className="font-titulo text-[28px] leading-tight font-extrabold tracking-tight lg:text-[34px]">{titulo}</h1>
        {subtitulo && <p className="text-sm text-suave lg:mt-1">{subtitulo}</p>}
      </div>
      {acoes && <div className="hidden gap-3 lg:flex">{acoes}</div>}
    </header>
  );
}

/** Barra de ações fixa acima do menu inferior, só no celular. */
export function AcoesCelular({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-[72px] z-10 flex gap-3 border-t border-borda bg-fundo/95 px-5 py-3 backdrop-blur lg:hidden">
      {children}
    </div>
  );
}

export function Avatar({ nome }: { nome: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-dourado-claro text-sm font-bold text-dourado-texto">
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function Rotulo({ children }: { children: ReactNode }) {
  return <p className="text-xs font-bold tracking-wide text-suave uppercase">{children}</p>;
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-borda p-6 text-center text-sm text-suave">{children}</p>;
}

export function Carregando() {
  return <div className="h-40 animate-pulse rounded-2xl bg-superficie" />;
}
