import type { DataISO } from "./tipos";

// Datas são tratadas como dias de calendário em UTC, para não sofrer com fuso.

export function paraData(d: DataISO): Date {
  const [a, m, dia] = d.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, dia));
}

export function paraISO(d: Date): DataISO {
  return d.toISOString().slice(0, 10);
}

export function somarDias(d: DataISO, dias: number): DataISO {
  const x = paraData(d);
  x.setUTCDate(x.getUTCDate() + dias);
  return paraISO(x);
}

export function diasEntre(a: DataISO, b: DataISO): number {
  return Math.round((paraData(b).getTime() - paraData(a).getTime()) / 86_400_000);
}

export function ehDomingo(d: DataISO): boolean {
  return paraData(d).getUTCDay() === 0;
}

/** Domingos de `inicio` até `fim`, inclusive. */
export function domingosEntre(inicio: DataISO, fim: DataISO): DataISO[] {
  const x = paraData(inicio);
  x.setUTCDate(x.getUTCDate() + ((7 - x.getUTCDay()) % 7));
  const out: DataISO[] = [];
  const limite = paraData(fim).getTime();
  while (x.getTime() <= limite) {
    out.push(paraISO(x));
    x.setUTCDate(x.getUTCDate() + 7);
  }
  return out;
}

/** Primeiro domingo a partir de `d` (inclusive). */
export function proximoDomingo(d: DataISO): DataISO {
  return domingosEntre(d, somarDias(d, 6))[0];
}

export function formatarBR(d: DataISO): string {
  const [a, m, dia] = d.split("-");
  return `${dia}/${m}/${a}`;
}

/** Hoje em Brasília. */
export function hojeBrasilia(agora: Date = new Date()): DataISO {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

export function primeiroDiaDoMes(d: DataISO): DataISO {
  return d.slice(0, 8) + "01";
}

export function ultimoDiaDoMes(d: DataISO): DataISO {
  const x = paraData(primeiroDiaDoMes(d));
  x.setUTCMonth(x.getUTCMonth() + 1);
  x.setUTCDate(0);
  return paraISO(x);
}

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function nomeMes(d: DataISO): string {
  return MESES[Number(d.slice(5, 7)) - 1];
}

/** "Dezembro de 2026" */
export function mesPorExtenso(d: DataISO): string {
  const m = nomeMes(d);
  return `${m[0].toUpperCase()}${m.slice(1)} de ${d.slice(0, 4)}`;
}

/** "20 de dezembro" */
export function diaPorExtenso(d: DataISO): string {
  return `${Number(d.slice(8, 10))} de ${nomeMes(d)}`;
}

/** "dez" */
export function mesCurto(d: DataISO): string {
  return nomeMes(d).slice(0, 3);
}

/** "2027-01" a partir de "2026-12" e +1. */
export function somarMeses(mes: string, n: number): string {
  const x = paraData(`${mes}-01`);
  x.setUTCMonth(x.getUTCMonth() + n);
  return paraISO(x).slice(0, 7);
}
