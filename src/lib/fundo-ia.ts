// Fundo de banner gerado por IA grátis (Pollinations: sem chave e sem cadastro).
// O servidor pede a imagem (src/integracoes/ia-imagem.ts). Se o limite grátis
// (1 imagem a cada 45 s por rede) estourar, a tela oferece abrir o mesmo endereço no
// celular: a pessoa salva a imagem e envia.
// Só a descrição do fundo vai no pedido: nada de nomes ou dados pessoais.

/** Sugestões prontas: rótulo na tela → descrição em inglês (a IA entende melhor). */
export const SUGESTOES_FUNDO: Record<string, string> = {
  "Luz dourada suave": "soft golden light rays",
  "Céu ao amanhecer": "sunrise sky with soft clouds",
  "Flores do campo": "wild field flowers, shallow depth of field",
  "Pão e cálice": "bread and wine chalice on a wooden table, still life",
  Natal: "christmas lights and pine branches",
  Páscoa: "empty tomb at dawn, easter morning light, garden",
};

/**
 * Palavras que levam a IA a desenhar pessoas ou corpos. O fundo é só paisagem, luz ou objetos:
 * a descrição livre com essas palavras é recusada antes de ir para a IA.
 */
const PROIBIDAS = [
  "mulher", "mulheres", "homem", "homens", "menina", "menino", "moça", "moca", "garota", "garoto", "rapaz",
  "criança", "crianca", "pessoa", "pessoas", "gente", "rosto", "corpo", "pele", "nu", "nua", "nus", "nuas",
  "pelad", "sensual", "sexy", "sex", "biquini", "biquíni", "lingerie", "modelo", "beijo", "casal", "noiva",
  "woman", "women", "girl", "boy", "man", "men", "person", "people", "face", "body", "nude", "naked", "kiss",
  "anjo", "angel", "jesus", "maria", "santo", "santa",
];

/** Motivo da recusa, ou null se a descrição pode ir para a IA. */
export function descricaoRecusada(descricao: string): string | null {
  const palavras = descricao
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/);
  const achou = PROIBIDAS.map((p) => p.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).some((p) =>
    p.endsWith("d") ? palavras.some((w) => w.startsWith(p)) : palavras.includes(p),
  );
  return achou ? "O fundo é só paisagem, luz ou objetos: descreva sem pessoas ou figuras." : null;
}

/** Pedido sempre de paisagem/natureza, para a IA não inventar figuras humanas. */
export function pedidoDoFundo(descricao: string): string {
  const tema = SUGESTOES_FUNDO[descricao.trim()] ?? descricao.trim();
  return [
    `serene landscape scenery with ${tema}`,
    "nature, sky and light only, empty scene, still life photography",
    "deep navy blue and warm gold tones, soft bokeh light",
    "calm, wholesome, family friendly, full-bleed background, edge to edge, large empty space, high quality",
  ].join(", ");
}

export function urlFundoIA(descricao: string, semente: number): string {
  return (
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(pedidoDoFundo(descricao)) +
    `?width=1080&height=1350&nologo=true&private=true&safe=true&seed=${semente}`
  );
}

/** Por quanto tempo a tela continua tentando sozinha antes de desistir. */
export const PRAZO_TENTATIVAS_SEG = 6 * 60;

/** Quantos segundos esperar antes de tentar de novo, pelo que o serviço respondeu. */
export function esperaDoServico(status: number, codigo?: string, mensagem?: string, retryAfter?: string | null): number {
  const pedida = Number(retryAfter) || Number(mensagem?.match(/retry after (\d+)\s*s/i)?.[1]);
  if (pedida > 0) return Math.min(Math.max(pedida, 5), 60);
  if (codigo === "FREE_LIMIT" || status === 402 || status === 429) return 45;
  if (status === 503 || codigo === "SERVICE_UNAVAILABLE") return 10;
  return 20;
}

/** Mensagem amigável para as respostas de erro do serviço grátis. */
export function erroDoServico(status: number, codigo?: string): string {
  if (codigo === "FREE_LIMIT" || status === 402 || status === 429) {
    return "O plano grátis faz 1 imagem a cada 45 segundos.";
  }
  if (status === 503 || codigo === "SERVICE_UNAVAILABLE") {
    return "Muita gente usando a IA agora.";
  }
  return "A IA não respondeu desta vez.";
}
