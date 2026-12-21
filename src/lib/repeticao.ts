import { diasEntre, paraData, paraISO, somarDias } from "@/domain/datas";

// Eventos que se repetem: cada repetição vira um evento de verdade (mesmo "serieId"),
// então calendário, Avisos e banners funcionam sem mudança e cada data pode ser editada à parte.

export const REPETICOES = ["semanal", "quinzenal", "mensal", "mensal-semana"] as const;
export type Repeticao = (typeof REPETICOES)[number];

/** Sem data final, repete por um ano. Limite de repetições de uma vez. */
export const MESES_SEM_FIM = 12;
export const MAX_REPETICOES = 60;

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const ORDEM = ["1º", "2º", "3º", "4º"];

export function ehRepeticao(x: unknown): x is Repeticao {
  return typeof x === "string" && (REPETICOES as readonly string[]).includes(x);
}

/** Dia da semana e qual deles no mês (1–4; 5 = último). */
function semanaDoMes(data: string) {
  const d = paraData(data);
  const n = Math.ceil(d.getUTCDate() / 7);
  return { diaSemana: d.getUTCDay(), n: n >= 5 ? 5 : n };
}

/** "Toda semana (sábado)", "Todo 1º sábado do mês"… */
export function rotuloDaRepeticao(regra: Repeticao, data: string): string {
  const { diaSemana, n } = semanaDoMes(data);
  const dia = DIAS[diaSemana];
  switch (regra) {
    case "semanal":
      return `Toda semana (${dia})`;
    case "quinzenal":
      return `A cada 15 dias (${dia})`;
    case "mensal":
      return `Todo mês no dia ${Number(data.slice(8, 10))}`;
    case "mensal-semana":
      return n === 5 ? `Último ${dia} do mês` : `Todo ${ORDEM[n - 1]} ${dia} do mês`;
  }
}

/** O dia `n` (1–4, ou 5 = último) do dia da semana `diaSemana` em um mês ("2027-03"). */
function enesimoDiaDaSemana(mes: string, diaSemana: number, n: number): string {
  const [a, m] = mes.split("-").map(Number);
  if (n === 5) {
    const ultimo = new Date(Date.UTC(a, m, 0));
    ultimo.setUTCDate(ultimo.getUTCDate() - ((ultimo.getUTCDay() - diaSemana + 7) % 7));
    return paraISO(ultimo);
  }
  const primeiro = new Date(Date.UTC(a, m - 1, 1));
  primeiro.setUTCDate(1 + ((diaSemana - primeiro.getUTCDay() + 7) % 7) + (n - 1) * 7);
  return paraISO(primeiro);
}

function mesSeguinte(mes: string, k: number): string {
  const [a, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + k, 1));
  return paraISO(d).slice(0, 7);
}

/**
 * Datas do evento repetido, a partir de `inicio` (inclusive) até `fim` (inclusive).
 * Sem `fim`, vai até um ano depois. "Todo mês no dia 31" pula os meses sem dia 31.
 */
export function datasDaRepeticao(inicio: string, regra: Repeticao, fim?: string | null): string[] {
  const limite = fim || somarDias(`${mesSeguinte(inicio.slice(0, 7), MESES_SEM_FIM)}${inicio.slice(7)}`, -1);
  const datas: string[] = [];
  const dentro = (d: string) => d >= inicio && d <= limite;
  if (regra === "semanal" || regra === "quinzenal") {
    const passo = regra === "semanal" ? 7 : 14;
    for (let d = inicio; d <= limite && datas.length < MAX_REPETICOES; d = somarDias(d, passo)) datas.push(d);
    return datas;
  }
  const { diaSemana, n } = semanaDoMes(inicio);
  const dia = inicio.slice(8, 10);
  for (let k = 0; datas.length < MAX_REPETICOES; k++) {
    const mes = mesSeguinte(inicio.slice(0, 7), k);
    if (`${mes}-01` > limite) break;
    let d: string;
    if (regra === "mensal") {
      d = `${mes}-${dia}`;
      if (paraISO(paraData(d)) !== d) continue; // dia que não existe no mês
    } else {
      d = enesimoDiaDaSemana(mes, diaSemana, n);
    }
    if (dentro(d)) datas.push(d);
  }
  return datas;
}

/** Leva uma data a outra mantendo a distância (para "este e os próximos" quando a data muda). */
export function deslocar(data: string, de: string, para: string): string {
  return somarDias(data, diasEntre(de, para));
}
