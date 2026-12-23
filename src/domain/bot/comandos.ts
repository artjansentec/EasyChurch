import type { Permissao } from "../tipos";

// Interpretação dos comandos do bot (seção 7 do REGRAS.md).

export type Comando =
  | { tipo: "escala" }
  | { tipo: "mes" }
  | { tipo: "avisos" }
  /** `dia`: "10/01" quando o coordenador diz o domingo; sem ele, vale o próximo. */
  | { tipo: "falta"; nome: string; dia?: string }
  | { tipo: "gerar" }
  | { tipo: "ajuda" };

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function interpretarComando(texto: string): Comando {
  const t = normalizar(texto);
  const [palavra] = t.split(" ");
  switch (palavra) {
    case "escala":
      return { tipo: "escala" };
    case "mes":
      return { tipo: "mes" };
    case "avisos":
    case "aviso":
    case "eventos":
      return { tipo: "avisos" };
    case "gerar":
      return { tipo: "gerar" };
    case "falta": {
      // Mantém o nome como foi digitado (sem o comando), para mostrar na resposta.
      let nome = texto.trim().replace(/\s+/g, " ").replace(/^\S+\s*/, "").trim();
      // "falta João 10/01" ou "falta João dia 10/01": a data é o domingo.
      const d = /(?:^|\s+)(?:(?:no|dia|em|domingo)\s+)*(\d{1,2})\/(\d{1,2})$/i.exec(nome);
      let dia: string | undefined;
      if (d) {
        dia = `${d[1].padStart(2, "0")}/${d[2].padStart(2, "0")}`;
        nome = nome.slice(0, d.index).trim();
      }
      return nome ? { tipo: "falta", nome, ...(dia ? { dia } : {}) } : { tipo: "ajuda" };
    }
    default:
      return { tipo: "ajuda" };
  }
}

/** Quem pode usar cada comando: quem só consulta não mexe na escala. */
export const PERMISSAO_DO_COMANDO: Record<Comando["tipo"], Permissao> = {
  escala: "consulta",
  mes: "consulta",
  avisos: "consulta",
  ajuda: "consulta",
  falta: "escala",
  gerar: "escala",
};

const AJUDA: { tipo: Comando["tipo"]; linha: string }[] = [
  { tipo: "escala", linha: "• *escala*: escala do próximo domingo + banner" },
  { tipo: "mes", linha: "• *mês*: escala do mês" },
  { tipo: "avisos", linha: "• *avisos*: eventos dos próximos 7 dias + banners" },
  { tipo: "falta", linha: "• *falta Nome*: troca a pessoa pelo backup (ou *falta Nome 10/01*)" },
  { tipo: "gerar", linha: "• *gerar*: gera a escala dos próximos meses" },
];

/** Lista de comandos que a pessoa pode usar. */
export function textoAjuda(pode: (tipo: Comando["tipo"]) => boolean): string {
  return ["Comandos:", ...AJUDA.filter((a) => pode(a.tipo)).map((a) => a.linha)].join("\n");
}

export const TEXTO_AJUDA = textoAjuda(() => true);

/** "10/01" → o próximo 10/01 a partir de hoje (ou de hoje mesmo), em AAAA-MM-DD. Null se a data não existe. */
export function dataDoDia(dia: string, hoje: string): string | null {
  const [d, m] = dia.split("/").map(Number);
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const ano = Number(hoje.slice(0, 4));
  for (const a of [ano, ano + 1]) {
    const iso = `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const real = new Date(`${iso}T12:00:00Z`);
    if (real.getUTCDate() !== d) continue; // 31/04, 30/02…
    if (iso >= hoje) return iso;
  }
  return null;
}

export type Encontrada<P> = { tipo: "uma"; pessoa: P } | { tipo: "varias"; pessoas: P[] } | { tipo: "nenhuma" };

/**
 * Acha a pessoa pelo nome digitado: primeiro o nome ou apelido exato, depois quem tem todas as
 * palavras digitadas no começo de alguma palavra do nome ("joao" acha "João Silva").
 */
export function encontrarPessoa<P extends { nome: string; apelido?: string | null }>(digitado: string, pessoas: P[]): Encontrada<P> {
  const alvo = normalizar(digitado);
  if (!alvo) return { tipo: "nenhuma" };
  const exatas = pessoas.filter((p) => normalizar(p.nome) === alvo || (p.apelido && normalizar(p.apelido) === alvo));
  if (exatas.length === 1) return { tipo: "uma", pessoa: exatas[0] };
  if (exatas.length > 1) return { tipo: "varias", pessoas: exatas };
  const partes = alvo.split(" ");
  const parecidas = pessoas.filter((p) => {
    const palavras = normalizar(`${p.nome} ${p.apelido ?? ""}`).split(" ");
    return partes.every((parte) => palavras.some((w) => w.startsWith(parte)));
  });
  if (parecidas.length === 1) return { tipo: "uma", pessoa: parecidas[0] };
  if (parecidas.length > 1) return { tipo: "varias", pessoas: parecidas };
  return { tipo: "nenhuma" };
}
