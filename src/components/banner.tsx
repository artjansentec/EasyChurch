import { Cruz } from "./marca";
import { cx } from "./ui";

/**
 * Banner no estilo do Figma (azul-noite com dourado), para mostrar na tela.
 * A versão em imagem para baixar fica em src/integracoes/banner.tsx.
 */
export function Banner({
  chamada,
  titulo,
  quando,
  rodape,
  grande = false,
}: {
  chamada: string;
  titulo: string;
  quando: string;
  rodape?: string;
  grande?: boolean;
}) {
  return (
    <div
      className={cx(
        "relative overflow-hidden rounded-2xl bg-noite text-white",
        grande ? "p-6 lg:aspect-[4/5] lg:p-10" : "p-5",
      )}
    >
      <div className="absolute -top-16 -right-16 size-48 rounded-full border-[18px] border-[#d4af5a]/15" />
      <p className={cx("font-bold tracking-[0.2em] text-[#d4af5a] uppercase", grande ? "text-sm" : "text-xs")}>{chamada}</p>
      <p className={cx("mt-2 font-titulo leading-tight font-bold", grande ? "text-[30px] lg:text-6xl" : "text-[26px]")}>{titulo}</p>
      <p className={cx("mt-4 inline-flex items-center gap-2 font-bold", grande ? "text-base" : "text-sm")}>
        <span className="size-2 rounded-full bg-[#d4af5a]" />
        {quando}
      </p>
      {rodape && (
        <div className={cx("flex items-center gap-2 text-sm text-white/80", grande ? "mt-4 lg:absolute lg:bottom-10 lg:left-10 lg:mt-0" : "mt-4")}>
          <Cruz className="scale-75" />
          {rodape}
        </div>
      )}
    </div>
  );
}
