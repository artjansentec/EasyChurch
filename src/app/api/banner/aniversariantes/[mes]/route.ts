import { connection } from "next/server";
import { imagemEmUso } from "@/casos-de-uso/fundos";
import { imagemBanner } from "@/integracoes/banner";
import { formatoDaUrl } from "@/lib/formatos";
import { nomeDoMes } from "@/lib/aniversarios";

// Banner dos aniversariantes do mês ("01" a "12"). Público (o WhatsApp baixa sem login),
// por isso não leva nomes: eles vão só no texto da mensagem.
export async function GET(req: Request, ctx: RouteContext<"/api/banner/aniversariantes/[mes]">) {
  await connection();
  const { mes } = await ctx.params;
  const n = /^\d{2}$/.test(mes) ? Number(mes) : 0;
  if (n < 1 || n > 12) return new Response("Mês inválido: use 01 a 12.", { status: 400 });
  return imagemBanner({
    formato: formatoDaUrl(req.url),
    chamada: "Aniversariantes",
    titulo: nomeDoMes(n).replace(/^./, (c) => c.toUpperCase()),
    quando: "Parabéns e muitas bênçãos!",
    nomeArquivo: `aniversariantes-${mes}`,
    fundo: await imagemEmUso("evento"),
  });
}
