// Aniversariantes: só dia e mês ("MM-DD"), sem ano. O dado fica no banco, nunca no GitHub.

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const DIAS_NO_MES = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const nomeDoMes = (mes: number) => MESES[mes - 1];
export const diasNoMes = (mes: number) => DIAS_NO_MES[mes - 1];

/** "MM-DD" válido (29/02 vale). */
export function aniversarioValido(v: string): boolean {
  const m = /^(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const mes = Number(m[1]);
  const dia = Number(m[2]);
  return mes >= 1 && mes <= 12 && dia >= 1 && dia <= diasNoMes(mes);
}

/** "05/01" para mostrar. */
export const aniversarioBR = (v: string) => `${v.slice(3, 5)}/${v.slice(0, 2)}`;

/** Quem faz aniversário no mês (1–12), por dia. Visitantes ficam de fora. */
export function aniversariantesDoMes<P extends { nome: string; apelido: string; aniversario: string | null; visitante?: boolean }>(
  pessoas: P[],
  mes: number,
): (P & { aniversario: string })[] {
  const mm = String(mes).padStart(2, "0");
  return pessoas
    .filter((p): p is P & { aniversario: string } => !p.visitante && !!p.aniversario && p.aniversario.startsWith(`${mm}-`))
    .sort((a, b) => a.aniversario.localeCompare(b.aniversario) || a.nome.localeCompare(b.nome));
}

/** Mensagem pronta para a Comunidade. */
export function textoAniversariantes(mes: number, lista: { apelido: string; nome: string; aniversario: string }[]): string {
  return [
    `🎂 *Aniversariantes de ${nomeDoMes(mes)}*`,
    "",
    ...lista.map((p) => `🎉 ${p.aniversario.slice(3, 5)} · ${p.apelido || p.nome}`),
    "",
    "Parabéns! Que o Senhor abençoe a vida de cada um de vocês com saúde, paz e alegria. 🙏",
  ].join("\n");
}
