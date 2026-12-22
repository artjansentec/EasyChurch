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
  "Pão e cálice": "bread and a simple cup on a wooden table, the Lord's Supper",
  "Cruz vazia": "a plain empty wooden cross on a hill at sunrise",
  "Bíblia aberta": "an open Bible with soft light on its pages",
  "Pomba e luz": "a white dove flying in rays of light, symbol of the Holy Spirit",
  "Bonequinhos felizes": "a group of happy smiling cartoon figures of a church family together, waving",
  "Bonequinhos louvando": "happy cartoon figures singing praise together with music notes around them",
  Natal: "christmas lights and pine branches",
  Páscoa: "empty tomb at dawn, easter morning light, garden",
};

/**
 * Palavras que levam a IA a conteúdo fora do escopo da igreja: corpo, nudez, sensualidade,
 * romance. Pessoas são permitidas só como bonequinhos (o estilo vira ilustração infantil).
 * Imagens de santos, Maria, anjos ou de Jesus ficam de fora (igreja protestante: só símbolos).
 * A descrição livre com essas palavras é recusada antes de ir para a IA.
 */
const PROIBIDAS = [
  "rosto", "corpo", "pele", "nu", "nua", "nus", "nuas", "pelad", "sensual", "sexy", "sex", "biquini",
  "lingerie", "modelo", "beijo", "beijando", "namorad", "noiva", "decote", "seio", "seios", "bumbum",
  "gostos", "face", "body", "skin", "nude", "naked", "kiss", "bikini", "swimsuit",
  "anjo", "anjos", "angel", "jesus", "cristo", "maria", "santo", "santa", "santos", "santas", "virgem", "papa",
  "estatua", "crucifixo", "terco",
];

/** Expressões da igreja que contêm palavras da lista, mas são permitidas. */
const PERMITIDAS = ["espirito santo", "santa ceia", "igreja de cristo"];

/** Palavras que indicam pessoas: o pedido sai em estilo de bonequinhos, não de foto. */
const PESSOAS = [
  "bonequinho", "boneco", "pessoa", "gente", "famili", "crianc", "mulher", "homem", "homens", "menin", "irmao",
  "irmaos", "irma", "irmas", "jovem", "jovens", "adolescent", "idos", "pastor", "pai", "pais", "mae", "maes",
  "bebe", "casal", "amigo", "amiga", "povo", "grupo", "coral", "figura", "personagem", "people", "person",
  "family", "child", "kid", "figure", "cartoon", "woman", "women", "man", "men", "girl", "boy",
];

function palavrasDe(texto: string): string[] {
  let t = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  for (const ok of PERMITIDAS) t = t.replaceAll(ok, " ");
  return t.split(/[^a-z0-9]+/).filter(Boolean);
}

/** Palavras "fortes" casam inteiras; as que são radicais (ex.: "pelad", "famili") casam pelo começo. */
function contem(palavras: string[], lista: string[]): boolean {
  return lista.some((p) => palavras.some((w) => w === p || (p.length >= 5 && w.startsWith(p))));
}

/** Motivo da recusa, ou null se a descrição pode ir para a IA. */
export function descricaoRecusada(descricao: string): string | null {
  return contem(palavrasDe(descricao), PROIBIDAS)
    ? "Fora do escopo da igreja: use paisagem, símbolos cristãos ou bonequinhos, sem corpo, romance ou imagens de santos."
    : null;
}

/** A descrição pede pessoas? Então o pedido vira ilustração de bonequinhos. */
export function pedePessoas(descricao: string): boolean {
  return contem(palavrasDe(descricao), PESSOAS);
}

/** Para que é o fundo: cada ocasião tem o seu tom (brief) e as suas sugestões. */
export type FinalidadeFundo =
  | "culto"
  | "culto-familia"
  | "acampamento"
  | "viagem"
  | "jovens"
  | "bazar"
  | "oracao"
  | "evangelizacao"
  | "evento";

/** Tamanho máximo da descrição livre (o modelo grátis lê ~1.000 letras; o brief usa o resto). */
export const MAX_DESCRICAO = 400;

interface Ocasiao {
  rotulo: string;
  /** Banner onde o fundo costuma ir: o da escala de domingo ou o dos eventos. */
  banner: "escala" | "evento";
  /** Abertura do brief, em inglês, sem palavras de negação. */
  abertura: string;
  /** O mesmo tom, em português, para mostrar na tela. */
  resumo: string;
  /** Sugestões próprias da ocasião: rótulo na tela → cena em inglês. */
  sugestoes: Record<string, string>;
}

const FAMILIA = "suitable for the whole family";

/**
 * Brief fixo da igreja por ocasião: toda imagem é pedida dentro desta direção, e a
 * descrição do coordenador entra no meio ("Scene"). Escrito em inglês porque a IA
 * entende melhor, sem palavras de negação (a IA costuma desenhar o que se diz para não desenhar).
 */
export const OCASIOES: Record<FinalidadeFundo, Ocasiao> = {
  culto: {
    rotulo: "Culto de domingo (escala)",
    banner: "escala",
    abertura: `Background artwork for a Christian church Sunday worship service. Reverent, peaceful, hopeful, simple and modest, ${FAMILIA}.`,
    resumo: "Culto de domingo: reverente, calmo, cheio de esperança, simples.",
    sugestoes: {},
  },
  "culto-familia": {
    rotulo: "Culto da família",
    banner: "evento",
    abertura: `Background artwork for a Christian church family worship service. Warm, tender, joyful and modest, celebrating families of all ages, ${FAMILIA}.`,
    resumo: "Culto da família: caloroso, carinhoso, alegre, famílias de todas as idades.",
    sugestoes: {
      "Família de bonequinhos": "a happy cartoon family of parents, grandparents and children holding hands in front of a small church",
      "Casa e Bíblia": "a cozy home table with an open Bible, a warm lamp and a vase of flowers",
    },
  },
  acampamento: {
    rotulo: "Acampamento",
    banner: "evento",
    abertura: `Background artwork for a Christian church camp retreat in nature. Adventurous, joyful, fresh and peaceful outdoor feeling, modest, ${FAMILIA}.`,
    resumo: "Acampamento: natureza, aventura, alegria, ar livre.",
    sugestoes: {
      "Barracas e fogueira": "camping tents by a lake at dusk with a warm campfire and pine trees",
      "Bonequinhos acampando": "happy cartoon figures around a campfire next to tents under a starry sky",
      "Trilha na montanha": "a forest trail leading to mountains at sunrise",
    },
  },
  viagem: {
    rotulo: "Viagem",
    banner: "evento",
    abertura: `Background artwork for a Christian church group trip. Cheerful and hopeful sense of journey and fellowship, modest, ${FAMILIA}.`,
    resumo: "Viagem: caminho, companheirismo, alegria de ir juntos.",
    sugestoes: {
      "Ônibus na estrada": "a friendly bus driving on a winding country road through green hills at sunrise",
      "Estrada ao pôr do sol": "an open road stretching to the horizon under a golden sunset",
      "Bonequinhos na viagem": "happy cartoon figures waving from the windows of a small bus on a country road",
    },
  },
  jovens: {
    rotulo: "Liga de jovens",
    banner: "evento",
    abertura: "Background artwork for a Christian church youth group meeting. Vibrant, energetic, modern, joyful and modest.",
    resumo: "Liga de jovens: vibrante, moderno, cheio de energia e alegria.",
    sugestoes: {
      "Música e luzes": "a guitar, a microphone and music notes with colorful stage lights",
      "Bonequinhos jovens": "happy cartoon teenagers playing guitar and singing together, music notes around them",
      "Esporte": "a soccer ball and a volleyball on green grass in bright afternoon light",
    },
  },
  bazar: {
    rotulo: "Bazar",
    banner: "evento",
    abertura: `Background artwork for a Christian church charity bazaar. Colorful, welcoming, cozy community market feeling, modest, ${FAMILIA}.`,
    resumo: "Bazar: colorido, acolhedor, clima de feirinha da comunidade.",
    sugestoes: {
      "Mesas do bazar": "market tables with folded clothes, books, toys and handmade crafts under colorful bunting flags",
      "Bonequinhos no bazar": "happy cartoon figures shopping at cheerful market stalls with bunting flags",
      "Bolos e doces": "homemade cakes and sweets on a table with a checkered tablecloth",
    },
  },
  oracao: {
    rotulo: "Grupo de oração",
    banner: "evento",
    abertura: "Background artwork for a small Christian prayer group meeting. Calm, intimate, warm and peaceful, soft evening light, modest, suitable for everyone.",
    resumo: "Grupo de oração: calmo, acolhedor, luz suave, clima de casa.",
    sugestoes: {
      "Sala acolhedora": "a cozy living room with a small circle of chairs, an open Bible on a coffee table and a warm lamp",
      "Vela e Bíblia": "a lit candle beside an open Bible on a wooden table, soft warm light in the evening",
      "Bonequinhos orando": "happy cartoon figures sitting in a circle with heads bowed in prayer, soft warm light",
    },
  },
  evangelizacao: {
    rotulo: "Evangelização",
    banner: "evento",
    abertura: "Background artwork for a Christian church evangelism outreach. Bright, hopeful and inviting, the good news shining like light, modest, suitable for everyone.",
    resumo: "Evangelização: luz, esperança, convite, boas-novas para todos.",
    sugestoes: {
      "Luz sobre a cidade": "warm sunlight breaking through clouds over a city at dawn",
      "Bíblia e caminho": "an open Bible on a bench beside a path leading toward a bright horizon",
      "Bonequinhos convidando": "happy cartoon figures handing out small cards with hearts on a sunny town square",
    },
  },
  evento: {
    rotulo: "Outro evento da igreja",
    banner: "evento",
    abertura: `Background artwork for a Christian church community gathering. Joyful, welcoming, warm and modest, ${FAMILIA}.`,
    resumo: "Evento da igreja: alegre, acolhedor, caloroso, simples.",
    sugestoes: {},
  },
};

/** Sugestões da ocasião primeiro, depois as gerais. */
export function sugestoesDa(finalidade: FinalidadeFundo): Record<string, string> {
  return { ...OCASIOES[finalidade].sugestoes, ...SUGESTOES_FUNDO };
}

const SIMBOLOS =
  "Protestant Christian symbols such as an open Bible, a plain empty wooden cross, a white dove, bread and a cup, a fish symbol, candles, light rays or a small simple church building";
const ESCOPO = `Only landscapes, nature, sky, light, or ${SIMBOLOS}, in a peaceful setting.`;
const ESTILO =
  "Soft cinematic photography, deep navy blue and warm gold palette, gentle glowing light, large calm empty area at the top, full-bleed edge to edge, high quality.";
/** Com pessoas: sempre bonequinhos de livro infantil, nunca foto (é o que evita imagens impróprias). */
const ESCOPO_BONEQUINHOS = `Cute simple cartoon figures like a children's Sunday school picture book: round heads, big friendly smiles, small chubby bodies, fully dressed in modest long-sleeved everyday clothes, shown small and from a distance. They may hold or stand near ${SIMBOLOS}.`;
const ESTILO_BONEQUINHOS =
  "Flat vector illustration, children's book style, clean shapes, deep navy blue and warm gold palette with soft pastel accents, large calm empty area at the top, full-bleed edge to edge.";

/** Resumo em português do que vai sempre junto com a descrição (mostrado na tela). */
export const RESUMO_BRIEF =
  "Sempre junto: imagem para igreja cristã protestante, adequada para toda a família; paisagem, natureza, céu, luz ou símbolos (Bíblia aberta, cruz vazia, pomba, pão e cálice, peixe, velas, igreja). Pessoas só como bonequinhos felizes de desenho infantil, bem vestidos e pequenos. Tons azul-noite e dourado, espaço livre no alto para o texto.";

/** Pedido completo: brief da igreja + a cena descrita pelo coordenador. */
export function pedidoDoFundo(descricao: string, finalidade: FinalidadeFundo = "culto"): string {
  const cena = (sugestoesDa(finalidade)[descricao.trim()] ?? descricao.trim()).slice(0, MAX_DESCRICAO);
  const bonequinhos = pedePessoas(descricao) || pedePessoas(cena);
  return [
    OCASIOES[finalidade].abertura,
    `Scene: ${cena}.`,
    bonequinhos ? ESCOPO_BONEQUINHOS : ESCOPO,
    bonequinhos ? ESTILO_BONEQUINHOS : ESTILO,
  ].join(" ");
}

export function urlFundoIA(descricao: string, semente: number, finalidade: FinalidadeFundo = "culto"): string {
  return (
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(pedidoDoFundo(descricao, finalidade)) +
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
