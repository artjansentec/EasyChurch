import "server-only";
import { erroDoServico, urlFundoIA } from "@/lib/fundo-ia";

// Pede o fundo à IA grátis (Pollinations) pelo servidor.
// Pelo navegador o serviço exige verificação anti-robô, então o pedido sai daqui.
// Só a descrição do fundo vai no pedido: nada de nomes ou dados pessoais.

const LIMITE_BYTES = 8 * 1024 * 1024;

export class IaIndisponivel extends Error {}

async function pedir(descricao: string, semente: number): Promise<Response> {
  try {
    return await fetch(urlFundoIA(descricao, semente), { signal: AbortSignal.timeout(90_000), cache: "no-store" });
  } catch {
    throw new IaIndisponivel("A IA demorou demais ou está fora do ar. Tente de novo daqui a pouco.");
  }
}

export async function gerarImagemIA(descricao: string, semente: number): Promise<Buffer> {
  let r = await pedir(descricao, semente);
  // "Cheio agora": o serviço pede para tentar de novo em ~10 s. Tenta uma vez só.
  if (r.status === 503) {
    const espera = Math.min(Number(r.headers.get("retry-after")) || 10, 15);
    await new Promise((ok) => setTimeout(ok, espera * 1000));
    r = await pedir(descricao, semente);
  }
  const tipo = r.headers.get("content-type") ?? "";
  if (!r.ok || !tipo.startsWith("image/")) {
    const corpo = (await r.json().catch(() => null)) as { error?: { code?: string } } | null;
    throw new IaIndisponivel(erroDoServico(r.status, corpo?.error?.code));
  }
  const dados = Buffer.from(await r.arrayBuffer());
  if (dados.length === 0 || dados.length > LIMITE_BYTES) throw new IaIndisponivel("A imagem veio com problema. Tente de novo.");
  return dados;
}
