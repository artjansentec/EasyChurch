import type { DataISO, Escalacao, Indisponibilidade } from "../tipos";

/** A pessoa marcou que não pode nesse dia? */
export function indisponivelEm(indisponibilidades: Indisponibilidade[], pessoaId: number | null, data: DataISO): boolean {
  return pessoaId !== null && indisponibilidades.some((i) => i.pessoaId === pessoaId && i.inicio <= data && data <= i.fim);
}

/**
 * Vagas já preenchidas com alguém que depois marcou a data como indisponível.
 * `ignorar`: funções que seguem outra (Oferta segue Ceia), para não contar duas vezes.
 */
export function conflitosDeIndisponibilidade(
  escalacoes: Escalacao[],
  indisponibilidades: Indisponibilidade[],
  ignorar: Set<number> = new Set(),
): Escalacao[] {
  return escalacoes.filter((e) => !ignorar.has(e.funcaoId) && indisponivelEm(indisponibilidades, e.pessoaId, e.data));
}
