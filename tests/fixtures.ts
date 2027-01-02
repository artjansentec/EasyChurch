import type { Combinacao, Contexto, Funcao, Nivel, Pessoa, Preferencia } from "@/domain/tipos";

export const F = {
  ed: 1,
  abertura: 2,
  canticos: 3,
  ceia: 4,
  ajudantes: 5,
  oferta: 6,
  leitura: 7,
  mensagem: 8,
} as const;

export const FUNCOES: Funcao[] = [
  { id: F.ed, slug: "escola-dominical", nome: "Escola Dominical", emoji: "📚", qtdPorDomingo: 1, ordem: 1 },
  { id: F.abertura, slug: "abertura", nome: "Abertura", emoji: "🎤", qtdPorDomingo: 1, ordem: 2 },
  { id: F.canticos, slug: "canticos", nome: "Cânticos", emoji: "🎶", qtdPorDomingo: 1, ordem: 3 },
  { id: F.ceia, slug: "ceia", nome: "Ceia", emoji: "🍞", qtdPorDomingo: 1, ordem: 4 },
  { id: F.ajudantes, slug: "ajudantes", nome: "Ajudantes", emoji: "🤝", qtdPorDomingo: 2, ordem: 5 },
  // Padrão: Oferta segue a Ceia (configuração "Ceia e Oferta juntas" ligada).
  { id: F.oferta, slug: "oferta", nome: "Oferta", emoji: "💰", qtdPorDomingo: 1, ordem: 6, segue: F.ceia },
  { id: F.leitura, slug: "leitura", nome: "Leitura", emoji: "📜", qtdPorDomingo: 1, ordem: 7 },
  { id: F.mensagem, slug: "mensagem", nome: "Mensagem", emoji: "✝️", qtdPorDomingo: 1, ordem: 8 },
];

export const COMBINACOES: Combinacao[] = [
  { funcaoA: F.ajudantes, funcaoB: F.leitura, frequencia: "comum" },
  { funcaoA: F.ceia, funcaoB: F.leitura, frequencia: "rara" },
  { funcaoA: F.abertura, funcaoB: F.ceia, frequencia: "permitida" },
  { funcaoA: F.abertura, funcaoB: F.ajudantes, frequencia: "permitida" },
  { funcaoA: F.abertura, funcaoB: F.leitura, frequencia: "permitida" },
  { funcaoA: F.abertura, funcaoB: F.canticos, frequencia: "permitida" },
  { funcaoA: F.ed, funcaoB: F.mensagem, frequencia: "rara" },
];

/** Monta um contexto a partir de { nome: { funcao: nivel } }. */
export function contexto(
  mapa: Record<string, Partial<Record<keyof typeof F, Exclude<Nivel, "nunca">>>>,
): Contexto & { id: (nome: string) => number } {
  const pessoas: Pessoa[] = [];
  const preferencias: Preferencia[] = [];
  Object.entries(mapa).forEach(([nome, prefs], i) => {
    pessoas.push({ id: i + 1, nome, apelido: nome, ativo: true });
    for (const [f, nivel] of Object.entries(prefs)) {
      preferencias.push({ pessoaId: i + 1, funcaoId: F[f as keyof typeof F], nivel: nivel! });
    }
  });
  return {
    funcoes: FUNCOES,
    pessoas,
    preferencias,
    combinacoes: COMBINACOES,
    indisponibilidades: [],
    id: (nome) => pessoas.find((p) => p.nome === nome)!.id,
  };
}

/** Uma igreja de 12 pessoas em que todas as vagas têm gente suficiente. */
export function igrejaCompleta() {
  return contexto({
    Luis: { ed: "gosta", mensagem: "pode" },
    Ana: { ed: "gosta" },
    Bruno: { abertura: "gosta", canticos: "pode", ajudantes: "pode" },
    Carla: { abertura: "gosta", leitura: "pode" },
    Washington: { canticos: "gosta" },
    Dani: { canticos: "gosta", abertura: "pode" },
    Clayton: { ceia: "gosta", leitura: "pode", oferta: "pode" },
    Edu: { ceia: "gosta", oferta: "gosta" },
    Tiago: { ajudantes: "gosta", oferta: "pode" },
    Joao: { ajudantes: "gosta", leitura: "gosta" },
    Fabio: { ajudantes: "pode", leitura: "gosta", oferta: "gosta" },
    Jairo: { mensagem: "gosta" },
    Gil: { mensagem: "gosta", ajudantes: "pode" },
  });
}
