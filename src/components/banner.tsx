import type { Formato } from "@/lib/formatos";
import { Cruz } from "./marca";
import { cx } from "./ui";

/** Mesmo véu do banner em imagem (src/integracoes/banner.tsx), para o texto ficar legível. */
const VEU =
  "linear-gradient(180deg, rgba(31,36,51,0.88) 0%, rgba(31,36,51,0.55) 40%, rgba(31,36,51,0.35) 65%, rgba(31,36,51,0.9) 100%)";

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
  fundoUrl,
  formato = "feed",
}: {
  chamada: string;
  titulo: string;
  quando: string;
  rodape?: string;
  grande?: boolean;
  /** Endereço do fundo (IA ou enviado). Sem ele, azul-noite liso com o círculo dourado. */
  fundoUrl?: string | null;
  /** Proporção da prévia (Avisos): feed 4:5, status 9:16, quadrado 1:1. */
  formato?: Formato;
}) {
  const proporcao =
    formato === "status"
      ? "mx-auto aspect-[9/16] w-full max-w-[340px] px-6 pt-20 pb-20 lg:px-8"
      : formato === "quadrado"
        ? "aspect-square p-6 lg:p-10"
        : "p-6 lg:aspect-[4/5] lg:p-10";
  return (
    <div
      className={cx(
        "relative isolate overflow-hidden rounded-2xl bg-noite text-white",
        grande ? proporcao : "p-5",
      )}
    >
      {fundoUrl ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fundoUrl} alt="" className="absolute inset-0 -z-10 size-full object-cover" />
          <div className="absolute inset-0 -z-10" style={{ backgroundImage: VEU }} />
        </>
      ) : (
        <div className="absolute -top-16 -right-16 size-48 rounded-full border-[18px] border-[#d4af5a]/15" />
      )}
      <p className={cx("font-bold tracking-[0.2em] text-[#d4af5a] uppercase", grande ? "text-sm" : "text-xs")}>{chamada}</p>
      <p
        className={cx(
          "mt-2 font-titulo leading-tight font-bold [overflow-wrap:anywhere]",
          // Palavra comprida (ex.: "Evangelização") diminui a letra para não passar da borda.
          // Status: a prévia é estreita (340 px), sem aumentar no computador.
          Math.max(...titulo.split(/\s+/).map((p) => p.length)) > 9
            ? grande ? (formato === "status" ? "text-[26px]" : "text-[24px] lg:text-5xl") : "text-[22px]"
            : grande ? (formato === "status" ? "text-[34px]" : "text-[30px] lg:text-6xl") : "text-[26px]",
          fundoUrl && "[text-shadow:0_2px_12px_rgba(0,0,0,0.45)]",
        )}
      >{titulo}</p>
      <p className={cx("mt-4 inline-flex items-center gap-2 font-bold", grande ? "text-base" : "text-sm")}>
        <span className="size-2 rounded-full bg-[#d4af5a]" />
        {quando}
      </p>
      {rodape && (
        <div
          className={cx(
            "flex items-center gap-2 text-sm text-white/80",
            !grande
              ? "mt-4"
              : formato === "feed"
                ? "mt-4 lg:absolute lg:bottom-10 lg:left-10 lg:mt-0"
                : formato === "status"
                  ? "absolute bottom-20 left-6 lg:left-8"
                  : "absolute bottom-6 left-6 lg:bottom-10 lg:left-10",
          )}
        >
          <Cruz className="scale-75" />
          {rodape}
        </div>
      )}
    </div>
  );
}
