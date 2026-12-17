import { formatarBR } from "../datas";
import type { DataISO, Escalacao, Funcao, Pessoa } from "../tipos";

const A_DEFINIR = "_a definir_";

/** Junta nomes no estilo "A", "A e B", "A, B e C". */
export function juntarNomes(nomes: string[]): string {
  if (nomes.length <= 1) return nomes[0] ?? "";
  return `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`;
}

/** Texto da escala para o WhatsApp (seção 6 do REGRAS.md). */
export function textoEscala(args: {
  data: DataISO;
  funcoes: Funcao[];
  pessoas: Pessoa[];
  escalacoes: Escalacao[];
}): string {
  const { data, funcoes, pessoas, escalacoes } = args;
  const nome = new Map(pessoas.map((p) => [p.id, p.apelido || p.nome]));

  const linhas = [...funcoes]
    .sort((a, b) => a.ordem - b.ordem)
    .map((f) => {
      const nomes = escalacoes
        .filter((e) => e.data === data && e.funcaoId === f.id)
        .sort((a, b) => a.vaga - b.vaga)
        .map((e) => (e.pessoaId !== null ? (nome.get(e.pessoaId) ?? A_DEFINIR) : A_DEFINIR));
      return `${f.emoji} *${f.nome}:* ${nomes.length ? juntarNomes(nomes) : A_DEFINIR}`;
    });

  return [
    `📖 *Escala de Domingo — ${formatarBR(data)}*`,
    "",
    "Boa tarde, irmãos!",
    "Segue a escala deste domingo. Estejamos prontos para prestar um louvor digno ao nosso glorioso Deus. 🙏",
    "",
    ...linhas,
    "",
    "Algum imprevisto? Avise o quanto antes.",
    "Grato a todos!",
  ].join("\n");
}

/** Escala do mês: um bloco curto por domingo. */
export function textoEscalaDoMes(args: {
  datas: DataISO[];
  funcoes: Funcao[];
  pessoas: Pessoa[];
  escalacoes: Escalacao[];
}): string {
  const { datas, funcoes, pessoas, escalacoes } = args;
  const nome = new Map(pessoas.map((p) => [p.id, p.apelido || p.nome]));
  const ordenadas = [...funcoes].sort((a, b) => a.ordem - b.ordem);

  const blocos = [...datas].sort().map((data) => {
    const linhas = ordenadas.map((f) => {
      const nomes = escalacoes
        .filter((e) => e.data === data && e.funcaoId === f.id)
        .sort((a, b) => a.vaga - b.vaga)
        .map((e) => (e.pessoaId !== null ? (nome.get(e.pessoaId) ?? A_DEFINIR) : A_DEFINIR));
      return `${f.emoji} ${f.nome}: ${nomes.length ? juntarNomes(nomes) : A_DEFINIR}`;
    });
    return [`*${formatarBR(data)}*`, ...linhas].join("\n");
  });

  return ["📅 *Escala do mês*", "", blocos.join("\n\n")].join("\n");
}

/**
 * Aviso para quem assumiu a vaga. Não existe parâmetro de motivo:
 * o motivo da falta nunca aparece (seção 4 do REGRAS.md).
 */
export function textoAvisoSubstituto(args: {
  nome: string;
  funcao: string;
  data: DataISO;
  eraBackupPrevisto: boolean;
}): string {
  const { nome, funcao, data, eraBackupPrevisto } = args;
  const motivo = eraBackupPrevisto
    ? `Você era o backup previsto para *${funcao}* no domingo ${formatarBR(data)} e agora está escalado.`
    : `Você foi escalado para *${funcao}* no domingo ${formatarBR(data)}.`;
  return [`Olá, ${nome}! 👋`, "", motivo, "", "Se tiver algum imprevisto, avise o quanto antes.", "Grato!"].join(
    "\n",
  );
}
