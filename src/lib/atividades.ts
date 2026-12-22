// Registro de atividades: assuntos do filtro e retenção.

export const TIPOS_ATIVIDADE = {
  escala: "Escala",
  pessoas: "Pessoas",
  agenda: "Agenda",
  avisos: "Avisos",
  fundos: "Fundos",
  acesso: "Acesso e senhas",
} as const;
export type TipoAtividade = keyof typeof TIPOS_ATIVIDADE;

export const DIAS_ATIVIDADES = 90;

export function ehTipoAtividade(v: unknown): v is TipoAtividade {
  return typeof v === "string" && v in TIPOS_ATIVIDADE;
}

/** "03/01" de "2027-01-03". */
export const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** Texto limpo e curto (o que vem do usuário, como o nome digitado na recuperação). */
export const curto = (s: string, max = 80) => s.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);
