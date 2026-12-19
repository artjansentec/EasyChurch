import type { Alerta, Contexto, Escalacao } from "../tipos";
import { OPCOES_PADRAO } from "../tipos";
import { Regras } from "./candidatos";

/**
 * Edição manual é sempre aceita (o coordenador manda), mas o sistema avisa
 * quando ela fere uma regra.
 */
export function avaliarEdicao(args: {
  escalacao: Escalacao;
  novaPessoaId: number;
  doDia: Escalacao[];
  contexto: Contexto;
}): Alerta[] {
  const { escalacao, novaPessoaId, doDia, contexto } = args;
  const regras = new Regras(contexto, OPCOES_PADRAO);
  const { data, funcaoId, vaga } = escalacao;
  const alertas: Alerta[] = [];

  if (regras.nivel(novaPessoaId, regras.principal(funcaoId)) === "nunca") {
    alertas.push({ data, funcaoId, vaga, tipo: "preferencia_nunca" });
  }
  if (!regras.disponivel(novaPessoaId, data)) {
    alertas.push({ data, funcaoId, vaga, tipo: "indisponivel" });
  }
  const outras = doDia
    .filter(
      (e) =>
        e.pessoaId === novaPessoaId &&
        !(regras.principal(e.funcaoId) === regras.principal(funcaoId) && e.vaga === vaga),
    )
    .map((e) => e.funcaoId);
  if (outras.length > 0 && regras.frequenciaParaAcumular(outras, funcaoId) === null) {
    alertas.push({ data, funcaoId, vaga, tipo: "conflito_no_dia" });
  }
  return alertas;
}
