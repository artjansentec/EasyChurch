// Dados fixos da igreja usados nas telas e banners (públicos, sem dados pessoais).
export const IGREJA = {
  nome: "Igreja de Cristo",
  horarioCulto: "10h",
  /** Início e duração do culto, para os convites do Google Agenda. */
  horaCulto: "10:00",
  duracaoCultoMin: 120,
  /** Lembretes de eventos, em dias antes (REGRAS.md, seção 5). */
  lembretesEvento: [30, 14, 7, 1],
} as const;
