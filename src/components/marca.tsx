/* eslint-disable @next/next/no-img-element */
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

export function Marca({ compacta = false }: { compacta?: boolean }) {
  return (
    <div className="flex items-start gap-2.5">
      <Cruz className="mt-1" />
      <div>
        <p className="font-titulo text-xl leading-tight font-bold">EasyChurch</p>
        {!compacta && <p className="text-xs text-suave">Igreja de Cristo</p>}
      </div>
    </div>
  );
}
