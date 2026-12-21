import "server-only";
import sharp from "sharp";

export const LARGURA_BANNER = 1080;
export const ALTURA_BANNER = 1350;

/**
 * Deixa a imagem no tamanho do banner (1080×1350, JPEG) e devolve em base64.
 * `cortarRodape`: tira a faixa de baixo, onde o serviço grátis de IA põe a marca dele.
 */
export async function prepararFundo(entrada: Buffer, cortarRodape = false): Promise<string> {
  let img = sharp(entrada, { failOn: "error", limitInputPixels: 40_000_000 }).rotate();
  if (cortarRodape) {
    const { width, height } = await img.metadata();
    if (!width || !height) throw new Error("Imagem inválida");
    const corte = Math.round(height * 0.08);
    img = sharp(await img.extract({ left: 0, top: 0, width, height: height - corte }).toBuffer());
  }
  const saida = await img
    .resize(LARGURA_BANNER, ALTURA_BANNER, { fit: "cover", position: "attention" })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  return saida.toString("base64");
}
