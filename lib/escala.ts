/**
 * Algoritmo da escala de domingo (regras em docs/REGRAS.md, seção 3).
 *
 * Para cada domingo e cada vaga de função:
 *  1. elegíveis: preferência "gosta" ou "pode" (nunca "nunca");
 *  2. remove indisponíveis na data;
 *  3. remove quem já está no domingo, salvo combinação permitida;
 *  4. prioriza "gosta", depois quem tem uma só função no dia;
 *  5. menor carga recente (histórico + o que já foi gerado);
 *  6. desempate por sorteio (seed reprodutível);
 *  7. o 2º colocado vira o backup previsto.
 */

export type Nivel = "gosta" | "pode" | "nunca";

export interface Funcao {
  id: string;
  nome: string;
  vagas: number;
}

export interface Pessoa {
  id: string;
  nome: string;
  preferencias: Record<string, Nivel>; // funcaoId -> nível (ausente = "nunca")
  indisponivel?: string[]; // datas ISO (AAAA-MM-DD)
}

/** Par de funções que a mesma pessoa pode acumular no mesmo domingo. */
export type Combinacao = [string, string];

export interface Escalacao {
  data: string;
  funcaoId: string;
  pessoaId: string | null; // null = vaga sem ninguém elegível
  backupId: string | null;
}

export interface Entrada {
  domingos: string[];
  funcoes: Funcao[];
  pessoas: Pessoa[];
  combinacoes?: Combinacao[];
  /** Quantas vezes cada pessoa serviu recentemente (pessoaId -> total). */
  historico?: Record<string, number>;
  seed?: number;
}

/** Gerador pseudoaleatório simples e reprodutível (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function podeCombinar(funcaoA: string, funcaoB: string, combinacoes: Combinacao[]): boolean {
  return combinacoes.some(([a, b]) => (a === funcaoA && b === funcaoB) || (a === funcaoB && b === funcaoA));
}

export function gerarEscala(entrada: Entrada): Escalacao[] {
  const { domingos, funcoes, pessoas, combinacoes = [] } = entrada;
  const carga: Record<string, number> = { ...(entrada.historico ?? {}) };
  const sorteio = rng(entrada.seed ?? Date.now());
  const resultado: Escalacao[] = [];

  for (const data of domingos) {
    const noDia: Record<string, string[]> = {}; // pessoaId -> funções no dia

    for (const funcao of funcoes) {
      for (let vaga = 0; vaga < funcao.vagas; vaga++) {
        const candidatos = pessoas
          .filter((p) => {
            const nivel = p.preferencias[funcao.id] ?? "nunca";
            if (nivel === "nunca") return false;
            if (p.indisponivel?.includes(data)) return false;
            const jaTem = noDia[p.id] ?? [];
            if (jaTem.includes(funcao.id)) return false;
            return jaTem.every((f) => podeCombinar(f, funcao.id, combinacoes));
          })
          .map((p) => ({
            p,
            gosta: p.preferencias[funcao.id] === "gosta" ? 0 : 1,
            acumula: (noDia[p.id]?.length ?? 0) > 0 ? 1 : 0,
            carga: carga[p.id] ?? 0,
            sorte: sorteio(),
          }))
          .sort((a, b) => a.acumula - b.acumula || a.gosta - b.gosta || a.carga - b.carga || a.sorte - b.sorte);

        const escolhido = candidatos[0]?.p ?? null;
        const backup = candidatos[1]?.p ?? null;

        if (escolhido) {
          (noDia[escolhido.id] ??= []).push(funcao.id);
          carga[escolhido.id] = (carga[escolhido.id] ?? 0) + 1;
        }
        resultado.push({ data, funcaoId: funcao.id, pessoaId: escolhido?.id ?? null, backupId: backup?.id ?? null });
      }
    }
  }
  return resultado;
}

/** Texto pronto para o WhatsApp (formato de docs/REGRAS.md, seção 6). */
export function textoWhatsApp(data: string, linhas: { funcao: string; nomes: string[] }[]): string {
  const [a, m, d] = data.split("-");
  const corpo = linhas.map((l) => `*${l.funcao}:* ${l.nomes.length ? l.nomes.join(" e ") : "—"}`).join("\n");
  return [
    `📖 *Escala de Domingo — ${d}/${m}/${a}*`,
    "",
    "Boa tarde, irmãos!",
    "Segue a escala deste domingo. Estejamos prontos para prestar um louvor digno ao nosso glorioso Deus. 🙏",
    "",
    corpo,
    "",
    "Algum imprevisto? Avise o quanto antes.",
    "Grato a todos!",
  ].join("\n");
}
