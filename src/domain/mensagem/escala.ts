import { formatarBR, mesPorExtenso } from "../datas";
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

  const titulo = datas.length ? `Escala de ${mesPorExtenso([...datas].sort()[0])}` : "Escala do mês";
  return [`📅 *${titulo}*`, "", blocos.join("\n\n")].join("\n");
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
  /** Link do Google Agenda com o evento pronto para salvar. */
  linkAgenda?: string;
}): string {
  const { nome, funcao, data, eraBackupPrevisto, linkAgenda } = args;
  const motivo = eraBackupPrevisto
    ? `Você era o backup previsto para *${funcao}* no domingo ${formatarBR(data)} e agora está escalado.`
    : `Você foi escalado para *${funcao}* no domingo ${formatarBR(data)}.`;
  return [
    `Olá, ${nome}! 👋`,
    "",
    motivo,
    ...(linkAgenda ? ["", `📅 Salve na sua agenda: ${linkAgenda}`] : []),
    "",
    "Se tiver algum imprevisto, avise o quanto antes.",
    "Grato!",
  ].join("\n");
}

/**
 * Mensagem individual com as datas da pessoa no mês e o arquivo da agenda
 * (abrir o arquivo adiciona todas as datas, com lembretes, na agenda do celular).
 */
export function textoDatasDaPessoa(args: {
  nome: string;
  mes: string;
  itens: { data: DataISO; funcao: string; emoji: string }[];
  linkArquivo: string;
}): string {
  const { nome, mes, itens, linkArquivo } = args;
  const ordenados = itens.toSorted((a, b) => a.data.localeCompare(b.data));
  return [
    `Olá, ${nome}! 👋`,
    "",
    `Suas datas na escala de *${mesPorExtenso(`${mes}-01`)}*:`,
    "",
    ...ordenados.map((i) => `• ${formatarBR(i.data).slice(0, 5)}: ${i.emoji} ${i.funcao}`),
    "",
    `📅 Para colocar tudo na sua agenda (com lembretes), abra: ${linkArquivo}`,
    "",
    "Algum imprevisto? Avise o quanto antes.",
    "Grato!",
  ].join("\n");
}
