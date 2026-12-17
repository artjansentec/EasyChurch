import { Suspense } from "react";
import { sairAction } from "@/actions/auth";
import { Marca } from "@/components/marca";
import { AlternarTema } from "@/components/shell/alternar-tema";
import { MenuInferior, MenuLateral } from "@/components/shell/navegacao";
import { Avatar } from "@/components/ui";
import { exigirLogin } from "@/lib/auth";

// Moldura do painel: menu lateral no computador, menu inferior no celular.
export default function LayoutPainel({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-[244px] shrink-0 flex-col border-r border-borda bg-superficie px-5 py-7 lg:flex">
        <Marca />
        <Suspense fallback={<div className="mt-10 h-60" />}>
          <MenuLateral />
        </Suspense>
        <div className="mt-auto flex flex-col gap-4">
          <AlternarTema />
          <Suspense fallback={<div className="h-10" />}>
            <Usuario />
          </Suspense>
        </div>
      </aside>

      <div className="flex-1 px-5 pt-6 pb-44 lg:px-10 lg:pt-8 lg:pb-10">
        <div className="mb-1 flex items-center justify-between lg:hidden">
          <Marca compacta />
          <AlternarTema className="w-auto gap-3 bg-transparent px-0 py-0 text-xs text-suave" />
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
    <div className="flex items-center gap-3 px-1">
      <Avatar nome={u.nome} />
      <div className="leading-tight">
        <p className="text-sm font-bold">{u.nome}</p>
        <form action={sairAction}>
          <button className="text-xs text-suave hover:underline">Sair</button>
        </form>
      </div>
    </div>
  );
}
