import "server-only";
import * as repo from "@/db/repos/fundos";
import { gerarImagemIA, IaIndisponivel } from "@/integracoes/ia-imagem";
import { prepararFundo } from "@/integracoes/imagem";
import type { FinalidadeFundo } from "@/lib/fundo-ia";
import { ErroDeRegra } from "./escala";

// Fundos dos banners: gerados por IA grátis ou enviados pelo coordenador.
// Ficam guardados no banco para não depender do serviço de IA toda vez.

const MAXIMO_GUARDADOS = 12;
export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp"];
export const TAMANHO_MAXIMO = 4 * 1024 * 1024;

async function guardar(descricao: string, origem: "ia" | "envio", imagem: string) {
  const id = await repo.salvarFundo({ descricao, origem, imagem });
  const emUso = [
    ...Object.values(await repo.fundosEmUso()).filter((x): x is number => x !== null),
    ...(await repo.fundosDeEventos()),
  ];
  await repo.limparFundosAntigos(MAXIMO_GUARDADOS, emUso);
  return id;
}

export type ResultadoIA = { pronto: true; id: number } | { pronto: false; motivo: string; esperaSeg: number };

/**
 * Uma tentativa de pedir o fundo à IA grátis. Pronto: guarda (cortando a marca do serviço).
 * Serviço cheio ou lento: devolve quanto esperar, e a tela tenta de novo sozinha.
 */
export async function gerarFundoComIA(
  descricao: string,
  semente: number,
  finalidade: FinalidadeFundo,
): Promise<ResultadoIA> {
  let bruta: Buffer;
  try {
    bruta = await gerarImagemIA(descricao, semente, finalidade);
  } catch (e) {
    if (e instanceof IaIndisponivel) return { pronto: false, motivo: e.message, esperaSeg: e.esperaSeg };
    throw e;
  }
  return { pronto: true, id: await guardar(descricao, "ia", await prepararFundo(bruta, true)) };
}

/**
 * Guarda uma imagem de fundo. `origem: "ia"` = veio da IA grátis (o navegador gerou):
 * corta a faixa de baixo, onde o serviço põe a marca dele.
 */
export async function enviarFundo(arquivo: File, origem: "ia" | "envio", descricao?: string) {
  if (!TIPOS_ACEITOS.includes(arquivo.type)) throw new ErroDeRegra("Envie uma imagem JPG, PNG ou WEBP.");
  if (arquivo.size > TAMANHO_MAXIMO) throw new ErroDeRegra("A imagem passa de 4 MB.");
  let imagem: string;
  try {
    imagem = await prepararFundo(Buffer.from(await arquivo.arrayBuffer()), origem === "ia");
  } catch {
    throw new ErroDeRegra("Não consegui abrir essa imagem.");
  }
  const nome = descricao?.trim().slice(0, 80) || arquivo.name.replace(/\.[^.]+$/, "").slice(0, 60) || "Imagem enviada";
  return { id: await guardar(nome, origem, imagem) };
}

export const {
  listarFundos,
  fundosEmUso,
  definirFundo,
  definirFundoDoEvento,
  apagarFundo,
  imagemEmUso,
  imagemDoFundo,
  imagemDoEvento,
} = repo;
