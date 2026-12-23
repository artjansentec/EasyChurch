import { connection } from "next/server";
import { buscarEvento } from "@/db/repos/eventos";
import { imagemDoEvento } from "@/casos-de-uso/fundos";
import { imagemBanner } from "@/integracoes/banner";
import { formatoDaUrl } from "@/lib/formatos";
import { chamadaDoEvento, quandoDoEvento } from "@/lib/eventos";

const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const hora = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" });

// Banner de evento da igreja. Público: eventos são avisos para toda a Comunidade.
export async function GET(req: Request, ctx: RouteContext<"/api/banner/evento/[id]">) {
  await connection();
  const id = Number((await ctx.params).id);
  const evento = Number.isInteger(id) && id > 0 ? await buscarEvento(id) : undefined;
  if (!evento) return new Response("Evento não encontrado.", { status: 404 });
  const h = hora.format(evento.inicio).replace(":00", "h").replace(":", "h");
  return imagemBanner({
    formato: formatoDaUrl(req.url),
    chamada: chamadaDoEvento(evento.tipo),
    titulo: evento.titulo,
    quando: quandoDoEvento(dia.format(evento.inicio), h, evento.ate),
    nomeArquivo: `evento-${id}`,
    fundo: await imagemDoEvento(evento.fundoId),
  });
}
