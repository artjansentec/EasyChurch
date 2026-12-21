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

export function pedidoDoFundo(descricao: string): string {
  const tema = SUGESTOES_FUNDO[descricao.trim()] ?? descricao.trim();
  return [
    tema,
    "minimal scenery, deep navy blue and warm gold tones, soft bokeh light",
    "calm, elegant, full-bleed background, edge to edge, large empty space, high quality",
  ].join(", ");
}

export function urlFundoIA(descricao: string, semente: number): string {
  return (
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(pedidoDoFundo(descricao)) +
    `?width=1080&height=1350&nologo=true&private=true&seed=${semente}`
  );
}

/** Mensagem amigável para as respostas de erro do serviço grátis. */
export function erroDoServico(status: number, codigo?: string): string {
  if (codigo === "FREE_LIMIT" || status === 402 || status === 429) {
    return "O serviço grátis faz 1 imagem a cada 45 segundos. Espere um pouco e tente de novo.";
  }
  if (status === 503 || codigo === "SERVICE_UNAVAILABLE") {
    return "O serviço grátis está cheio agora. Tente de novo em alguns segundos.";
  }
  return "O serviço grátis de IA não respondeu. Tente de novo ou envie uma imagem.";
}
