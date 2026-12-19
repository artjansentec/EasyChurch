import type { Funcao } from "../tipos";

/**
 * Funções que a mesma pessoa sempre faz juntas no mesmo domingo (REGRAS.md, seção 1).
 * A primeira de cada grupo é a principal: a escala é montada por ela e as outras copiam.
 */
export const FUNCOES_JUNTAS: string[][] = [["ceia", "oferta"]];

export interface GrupoFuncao {
  principal: Funcao;
  /** Todas as funções do grupo, a principal primeiro. */
  funcoes: Funcao[];
  ids: number[];
  /** "Ceia e Oferta". */
  nome: string;
}

/** Mapa função seguidora → função principal. */
export function mapaSeguidoras(funcoes: Funcao[]): Map<number, number> {
  const porSlug = new Map(funcoes.map((f) => [f.slug, f]));
  const m = new Map<number, number>();
  for (const grupo of FUNCOES_JUNTAS) {
    const [principal, ...resto] = grupo.map((s) => porSlug.get(s));
    if (!principal) continue;
    for (const f of resto) if (f) m.set(f.id, principal.id);
  }
  return m;
}

/** Funções na ordem da escala, com cada grupo junto numa linha só. */
export function agruparFuncoes(funcoes: Funcao[]): GrupoFuncao[] {
  const segue = mapaSeguidoras(funcoes);
  const ordenadas = [...funcoes].sort((a, b) => a.ordem - b.ordem);
  return ordenadas
    .filter((f) => !segue.has(f.id))
    .map((principal) => {
      const doGrupo = [principal, ...ordenadas.filter((f) => segue.get(f.id) === principal.id)];
      return {
        principal,
        funcoes: doGrupo,
        ids: doGrupo.map((f) => f.id),
        nome: juntarComE(doGrupo.map((f) => f.nome)),
      };
    });
}

/** Grupo de uma função qualquer (principal ou seguidora). */
export function grupoDa(funcoes: Funcao[], funcaoId: number): GrupoFuncao | undefined {
  const principal = mapaSeguidoras(funcoes).get(funcaoId) ?? funcaoId;
  return agruparFuncoes(funcoes).find((g) => g.principal.id === principal);
}

function juntarComE(nomes: string[]): string {
  return nomes.length <= 1 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}
