import "server-only";
import { erroDoServico, esperaDoServico, type FinalidadeFundo, urlFundoIA } from "@/lib/fundo-ia";

// Pede o fundo à IA grátis (Pollinations) pelo servidor.
// Pelo navegador o serviço exige verificação anti-robô, então o pedido sai daqui.
// Só a descrição do fundo vai no pedido: nada de nomes ou dados pessoais.

const LIMITE_BYTES = 8 * 1024 * 1024;

/** O serviço não entregou agora; `esperaSeg` diz quando vale tentar de novo. */
export class IaIndisponivel extends Error {
  constructor(
    message: string,
    readonly esperaSeg: number,
  ) {
    super(message);
  }
}

/** Uma tentativa só: quem chama decide se tenta de novo (a tela tenta sozinha, mostrando a espera). */
export async function gerarImagemIA(
  descricao: string,
  semente: number,
  finalidade: FinalidadeFundo,
): Promise<Buffer> {
  let r: Response;
  try {
    r = await fetch(urlFundoIA(descricao, semente, finalidade), { signal: AbortSignal.timeout(60_000), cache: "no-store" });
  } catch {
    throw new IaIndisponivel("A IA demorou demais para responder (muita gente usando).", 10);
  }
  const tipo = r.headers.get("content-type") ?? "";
  if (!r.ok || !tipo.startsWith("image/")) {
    const corpo = (await r.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
    const { code, message } = corpo?.error ?? {};
    throw new IaIndisponivel(
      erroDoServico(r.status, code),
      esperaDoServico(r.status, code, message, r.headers.get("retry-after")),
    );
  }
  const dados = Buffer.from(await r.arrayBuffer());
  if (dados.length === 0 || dados.length > LIMITE_BYTES) throw new IaIndisponivel("A imagem veio com problema.", 5);
  return dados;
}
