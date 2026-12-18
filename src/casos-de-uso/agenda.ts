import "server-only";
import { IGREJA } from "@/config/igreja";
import * as repo from "@/db/repos/escala";
import { eventoDaEscala, gerarIcs } from "@/domain/agenda/ics";
import { primeiroDiaDoMes, ultimoDiaDoMes } from "@/domain/datas";
import { textoDatasDaPessoa } from "@/domain/mensagem/escala";
import { lerTokenAgenda, urlArquivoAgenda } from "@/lib/link-agenda";

// Agenda por link ou arquivo: o coordenador encaminha, a pessoa salva na agenda dela.

/** Uma mensagem por pessoa escalada no mês, com as datas e o link do arquivo da agenda. */
export async function datasDasPessoasNoMes(mes: string) {
  const inicio = primeiroDiaDoMes(`${mes}-01`);
  const linhas = await repo.escaladosComFuncao(inicio, ultimoDiaDoMes(inicio));
  const porPessoa = Map.groupBy(linhas, (l) => l.pessoaId!);
  return [...porPessoa.entries()]
    .map(([pessoaId, itens]) => {
      const nome = itens[0].apelido || itens[0].nome;
      const linkArquivo = urlArquivoAgenda({ tipo: "pessoa", pessoaId, mes });
      return {
        pessoaId,
        nome,
        quantidade: itens.length,
        linkArquivo,
        texto: textoDatasDaPessoa({ nome, mes, itens, linkArquivo }),
      };
    })
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** Conteúdo do arquivo .ics de um link assinado (gerado na hora, sempre com a escala atual). */
export async function arquivoDaAgenda(token: string): Promise<{ nome: string; ics: string } | null> {
  const alvo = lerTokenAgenda(token);
  if (!alvo) return null;
  let linhas;
  if (alvo.tipo === "pessoa") {
    const inicio = primeiroDiaDoMes(`${alvo.mes}-01`);
    linhas = await repo.escaladosComFuncao(inicio, ultimoDiaDoMes(inicio), alvo.pessoaId);
  } else {
    const e = await repo.buscarEscalacao(alvo.escalacaoId);
    if (!e || e.pessoaId !== alvo.pessoaId) return null; // a vaga mudou de pessoa
    linhas = (await repo.escaladosComFuncao(e.data, e.data, alvo.pessoaId)).filter((l) => l.id === e.id);
  }
  const eventos = linhas.map(eventoDaEscala);
  const nome = alvo.tipo === "pessoa" ? `escala-${alvo.mes}` : `escala-${linhas[0]?.data ?? "vaga"}`;
  return { nome, ics: gerarIcs(`Escala · ${IGREJA.nome}`, eventos) };
}
