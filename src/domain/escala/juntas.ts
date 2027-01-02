import type { Funcao } from "../tipos";

/**
 * Funções que podem andar juntas (a mesma pessoa no mesmo domingo), REGRAS.md, seção 1.
 * A primeira de cada grupo é a principal: a escala é montada por ela e as outras copiam.
 * Só valem quando a configuração está ligada (padrão: ligada). Desligada, são funções separadas.
 */
export const FUNCOES_JUNTAS: string[][] = [["ceia", "oferta"]];

/** Chave na tabela config. "0" = separadas; qualquer outro valor (ou nada) = juntas. */
export const CHAVE_CEIA_OFERTA_JUNTAS = "ceia_oferta_juntas";

export function ceiaOfertaJuntas(valor: string | undefined): boolean {
  return valor !== "0";
}

/** Marca em cada função seguidora quem ela segue (ou tira a marca, se desligado). */
export function aplicarJuntas<T extends Funcao>(funcoes: T[], ligado: boolean): T[] {
  const porSlug = new Map(funcoes.map((f) => [f.slug, f]));
  const segue = new Map<number, number>();
  if (ligado) {
    for (const grupo of FUNCOES_JUNTAS) {
      const [principal, ...resto] = grupo.map((slug) => porSlug.get(slug));
      if (!principal) continue;
      for (const f of resto) if (f) segue.set(f.id, principal.id);
    }
  }
  return funcoes.map((f) => {
    const copia = { ...f };
    delete copia.segue;
    return (segue.has(f.id) ? { ...copia, segue: segue.get(f.id) } : copia) as T;
  });
}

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
  const ids = new Set(funcoes.map((f) => f.id));
  const m = new Map<number, number>();
  for (const f of funcoes) if (f.segue !== undefined && ids.has(f.segue)) m.set(f.id, f.segue);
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
