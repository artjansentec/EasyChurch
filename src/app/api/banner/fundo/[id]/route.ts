import { connection } from "next/server";
import { imagemDoFundo } from "@/casos-de-uso/fundos";

// Fundo de banner (imagem sem textos nem dados pessoais). O id nunca muda de imagem: cache longo.
export async function GET(_req: Request, ctx: RouteContext<"/api/banner/fundo/[id]">) {
  await connection();
  const id = Number((await ctx.params).id);
  const imagem = Number.isInteger(id) && id > 0 ? await imagemDoFundo(id) : undefined;
  if (!imagem) return new Response("Fundo não encontrado.", { status: 404 });
  return new Response(Buffer.from(imagem, "base64"), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
