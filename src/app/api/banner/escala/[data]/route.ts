import { connection } from "next/server";
import { IGREJA } from "@/config/igreja";
import { diaPorExtenso, ehDomingo } from "@/domain/datas";
import { imagemEmUso } from "@/casos-de-uso/fundos";
import { imagemBanner } from "@/integracoes/banner";
import { formatoDaUrl } from "@/lib/formatos";

// Banner da escala de domingo. Público: mostra só a data e o horário (sem nomes).
export async function GET(req: Request, ctx: RouteContext<"/api/banner/escala/[data]">) {
  await connection();
  const { data } = await ctx.params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data) || !ehDomingo(data)) {
    return new Response("Data inválida: use um domingo no formato AAAA-MM-DD.", { status: 400 });
  }
  return imagemBanner({
    formato: formatoDaUrl(req.url),
    chamada: "Escala de domingo",
    titulo: diaPorExtenso(data),
    quando: `Culto às ${IGREJA.horarioCulto}`,
    nomeArquivo: `escala-${data}`,
    fundo: await imagemEmUso("escala"),
  });
}
