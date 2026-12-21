import { agruparFuncoes, type GrupoFuncao } from "./juntas";
import type { Escalacao, Funcao, Pessoa, Preferencia } from "../tipos";

export interface LinhaEquilibrio {
  pessoa: Pessoa;
  /** Vezes por grupo de função (chave: id da função principal). */
  porFuncao: Record<number, number>;
  total: number;
  backups: number;
  /** Muito acima ou abaixo da média das pessoas ativas. */
  destaque: "acima" | "abaixo" | null;
}

/**
 * Quantas vezes cada pessoa serviu (ou vai servir) no período, por função.
 * Ceia e Oferta contam uma vez só (como no cálculo da escala). Visitantes ficam de fora, e
 * também quem não serve em nenhuma função (ex.: conta só de coordenador), a menos que tenha sido escalado.
 * "Acima": 50% acima da média; "abaixo": metade da média ou menos (só quem está ativo).
 */
export function calcularEquilibrio(
  escalacoes: Escalacao[],
  funcoes: Funcao[],
  pessoas: Pessoa[],
  preferencias: Preferencia[] = [],
): { grupos: GrupoFuncao[]; linhas: LinhaEquilibrio[]; media: number } {
  const grupos = agruparFuncoes(funcoes);
  const principalDe = new Map<number, number>();
  for (const g of grupos) for (const id of g.ids) principalDe.set(id, g.principal.id);
  const seguidoras = new Set(grupos.flatMap((g) => g.ids.filter((id) => id !== g.principal.id)));

  const serve = new Set(preferencias.filter((p) => p.nivel !== "nunca").map((p) => p.pessoaId));
  const escalados = new Set(escalacoes.flatMap((e) => [e.pessoaId, e.backupPessoaId]));
  const linhas = pessoas
    .filter((p) => !p.visitante && (serve.has(p.id) || escalados.has(p.id) || preferencias.length === 0))
    .map((pessoa) => {
      const porFuncao: Record<number, number> = {};
      let total = 0;
      let backups = 0;
      for (const e of escalacoes) {
        if (seguidoras.has(e.funcaoId)) continue;
        if (e.pessoaId === pessoa.id) {
          const g = principalDe.get(e.funcaoId) ?? e.funcaoId;
          porFuncao[g] = (porFuncao[g] ?? 0) + 1;
          total++;
        }
        if (e.backupPessoaId === pessoa.id) backups++;
      }
      return { pessoa, porFuncao, total, backups, destaque: null as LinhaEquilibrio["destaque"] };
    });

  const ativos = linhas.filter((l) => l.pessoa.ativo);
  const media = ativos.length ? ativos.reduce((t, l) => t + l.total, 0) / ativos.length : 0;
  for (const l of ativos) {
    if (media > 0 && l.total >= media * 1.5) l.destaque = "acima";
    else if (media > 0 && l.total <= media * 0.5) l.destaque = "abaixo";
  }
  linhas.sort((a, b) => b.total - a.total || a.pessoa.nome.localeCompare(b.pessoa.nome));
  return { grupos, linhas, media };
}
