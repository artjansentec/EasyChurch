import { Suspense } from "react";
import { sairAction } from "@/actions/auth";
import { Marca } from "@/components/marca";
import { AlternarTema } from "@/components/shell/alternar-tema";
import { MenuInferior, MenuLateral } from "@/components/shell/navegacao";
import { RecolherMenu } from "@/components/shell/recolher-menu";
import { Avatar } from "@/components/ui";
import { exigirLogin } from "@/lib/auth";

// Moldura do painel: menu lateral no computador, menu inferior no celular.
export default function LayoutPainel({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-[208px] shrink-0 flex-col border-r border-borda bg-superficie px-3.5 py-6 transition-[width] dark:bg-[#0d1428] lg:flex recolhido:w-[76px]">
        <Marca recolhivel />
        <Suspense fallback={<div className="mt-10 h-60" />}>
          <MenuLateral />
        </Suspense>
        <div className="mt-auto flex flex-col gap-5">
          <RecolherMenu />
          <AlternarTema className="recolhido:hidden" />
          <AlternarTema compacto className="mx-auto hidden bg-fundo recolhido:flex" />
          <Suspense fallback={<div className="h-10" />}>
            <Usuario />
          </Suspense>
        </div>
      </aside>

      {/* relative: a cena da Escala ocupa o topo desta área, de ponta a ponta. */}
      <div className="relative min-w-0 flex-1 px-5 pt-6 pb-44 lg:px-8 lg:pt-10 lg:pb-10">
        <div className="relative z-[1] mb-4 flex items-center justify-between lg:hidden">
          <Marca compacta />
          <AlternarTema compacto />
        </div>
        {children}
      </div>

      <Suspense>
        <MenuInferior />
      </Suspense>
    </div>
  );
}

async function Usuario() {
  const u = await exigirLogin();
  return (
    <div className="flex items-center gap-3 px-1 recolhido:flex-col recolhido:gap-1 recolhido:px-0" title={u.nome}>
      <Avatar nome={u.nome} />
      <div className="leading-tight recolhido:text-center">
        <p className="text-sm font-bold recolhido:sr-only">{u.nome}</p>
        <form action={sairAction}>
          <button className="text-xs text-suave hover:underline">Sair</button>
        </form>
      </div>
    </div>
  );
}
