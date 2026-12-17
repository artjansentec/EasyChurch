import type { Combinacao, Frequencia } from "../tipos";

const PESO: Record<Frequencia, number> = { comum: 0, permitida: 1, rara: 2 };

export function pesoFrequencia(f: Frequencia): number {
  return PESO[f];
}

/** Índice "a-b" → frequência, com o par sempre em ordem crescente. */
export function indexarCombinacoes(combinacoes: Combinacao[]): Map<string, Frequencia> {
  const m = new Map<string, Frequencia>();
  for (const c of combinacoes) m.set(chavePar(c.funcaoA, c.funcaoB), c.frequencia);
  return m;
}

export function chavePar(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

/**
 * Se uma pessoa que já tem `funcoesNoDia` pode também pegar `nova`.
 * Devolve a frequência mais restritiva entre os pares, ou null se algum par não é permitido.
 */
export function frequenciaParaAcumular(
  indice: Map<string, Frequencia>,
  funcoesNoDia: number[],
  nova: number,
  maxFuncoes: number,
): Frequencia | null {
  if (funcoesNoDia.length === 0) return "comum";
  if (funcoesNoDia.length >= maxFuncoes) return null;
  if (funcoesNoDia.includes(nova)) return null;
  let pior: Frequencia = "comum";
  for (const f of funcoesNoDia) {
    const freq = indice.get(chavePar(f, nova));
    if (!freq) return null;
    if (PESO[freq] > PESO[pior]) pior = freq;
  }
  return pior;
}
