import "server-only";
import { ImageResponse } from "next/og";
import { IGREJA } from "@/config/igreja";
import { type Formato, FORMATOS } from "@/lib/formatos";

// Banner em imagem: feed 1080×1350 (padrão), status 1080×1920 e quadrado 1080×1080.
// Mesmo visual do componente <Banner>: azul-noite, dourado, Playfair Display e Inter.

/**
 * Margens por formato. No status, o WhatsApp põe o nome em cima e a barra de resposta embaixo:
 * o texto fica longe das bordas. No quadrado, sobra menos altura: letras um pouco menores.
 */
const LAYOUT: Record<Formato, { padX: number; padTop: number; padBottom: number; escala: number }> = {
  feed: { padX: 96, padTop: 96, padBottom: 96, escala: 1 },
  status: { padX: 96, padTop: 300, padBottom: 300, escala: 1.08 },
  quadrado: { padX: 88, padTop: 84, padBottom: 80, escala: 0.86 },
};
const NOITE = "#1F2433";
const DOURADO = "#D4AF5A";

/** Baixa só as letras usadas, direto do Google Fonts (grátis, sem guardar arquivo no projeto). */
async function fonte(familia: string, peso: number, texto: string): Promise<ArrayBuffer> {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(familia)}:wght@${peso}&text=${encodeURIComponent(texto)}`;
  const css = await (await fetch(url, { cache: "force-cache" })).text();
  const arquivo = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!arquivo) throw new Error(`Fonte ${familia} indisponível`);
  return (await fetch(arquivo, { cache: "force-cache" })).arrayBuffer();
}

/** Escurece o fundo atrás dos textos, para ler bem com qualquer imagem. */
/**
 * Tamanho do título para caber na largura (880 px úteis): palavras compridas como
 * "Acampamento" ou "Evangelização" não podem passar da borda; títulos longos diminuem.
 */
export function tamanhoTitulo(titulo: string): number {
  const maior = Math.max(...titulo.split(/\s+/).map((p) => p.length), 1);
  const porPalavra = Math.floor(880 / (maior * 0.62));
  const porTotal = titulo.length > 40 ? 96 : titulo.length > 24 ? 120 : 150;
  return Math.max(64, Math.min(150, porPalavra, porTotal));
}

export const VEU_FUNDO =
  "linear-gradient(180deg, rgba(31,36,51,0.88) 0%, rgba(31,36,51,0.55) 40%, rgba(31,36,51,0.35) 65%, rgba(31,36,51,0.9) 100%)";

export async function imagemBanner(args: {
  chamada: string;
  titulo: string;
  quando: string;
  nomeArquivo: string;
  /** Fundo em JPEG base64 (gerado por IA ou enviado). Sem ele, o fundo é azul-noite liso. */
  fundo?: string | null;
  formato?: Formato;
}) {
  const { chamada, titulo, quando, nomeArquivo, fundo, formato = "feed" } = args;
  const { largura: LARGURA, altura: ALTURA } = FORMATOS[formato];
  const l = LAYOUT[formato];
  const rodape = IGREJA.nome;
  const [playfair, inter] = await Promise.all([
    fonte("Playfair Display", 700, titulo),
    fonte("Inter", 700, `${chamada.toUpperCase()}${quando}${rodape}`),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          backgroundColor: NOITE,
          color: "white",
          padding: `${l.padTop}px ${l.padX}px ${l.padBottom}px`,
          position: "relative",
          fontFamily: "Inter",
        }}
      >
        {fundo && (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img
            src={`data:image/jpeg;base64,${fundo}`}
            width={LARGURA}
            height={ALTURA}
            // O fundo é 1080×1350: "cover" recorta para o status e o quadrado sem esticar.
            style={{ position: "absolute", top: 0, left: 0, width: LARGURA, height: ALTURA, objectFit: "cover" }}
          />
        )}
        {fundo && (
          <div style={{ position: "absolute", top: 0, left: 0, width: LARGURA, height: ALTURA, backgroundImage: VEU_FUNDO }} />
        )}
        <div
          style={{
            display: fundo ? "none" : "flex",
            position: "absolute",
            top: -180,
            right: -180,
            width: 520,
            height: 520,
            borderRadius: 9999,
            border: `48px solid rgba(212,175,90,0.15)`,
          }}
        />
        <div style={{ fontSize: Math.round(34 * l.escala), letterSpacing: 8, color: DOURADO, fontWeight: 700 }}>{chamada.toUpperCase()}</div>
        <div
          style={{
            marginTop: 28,
            fontFamily: "Playfair Display",
            fontSize: Math.round(tamanhoTitulo(titulo) * Math.min(l.escala, 1)),
            lineHeight: 1.05,
            fontWeight: 700,
            textShadow: fundo ? "0 4px 24px rgba(0,0,0,0.45)" : "none",
          }}
        >
          {titulo}
        </div>
        <div style={{ marginTop: 48 * l.escala, display: "flex", alignItems: "center", fontSize: Math.round(44 * l.escala), fontWeight: 700 }}>
          <div style={{ width: 20, height: 20, borderRadius: 9999, backgroundColor: DOURADO, marginRight: 22 }} />
          {quando}
        </div>
        <div style={{ marginTop: "auto", display: "flex", alignItems: "center", fontSize: 36, color: "rgba(255,255,255,0.8)" }}>
          {/* Cruz do Figma (duas barras douradas) */}
          <div style={{ position: "relative", width: 44, height: 44, marginRight: 22, display: "flex" }}>
            <div style={{ position: "absolute", left: 17, top: 0, width: 11, height: 44, borderRadius: 2, backgroundColor: DOURADO }} />
            <div style={{ position: "absolute", left: 0, top: 11, width: 44, height: 11, borderRadius: 2, backgroundColor: DOURADO }} />
          </div>
          {rodape}
        </div>
      </div>
    ),
    {
      width: LARGURA,
      height: ALTURA,
      fonts: [
        { name: "Playfair Display", data: playfair, weight: 700, style: "normal" },
        { name: "Inter", data: inter, weight: 700, style: "normal" },
      ],
      headers: {
        "Content-Disposition": `inline; filename="${nomeArquivo}${formato === "feed" ? "" : `-${formato}`}.png"`,
        "Cache-Control": "public, max-age=300",
      },
    },
  );
}
