// Interpretação dos comandos do bot (seção 7 do REGRAS.md). Usado na Fase 4.

export type Comando =
  | { tipo: "escala" }
  | { tipo: "mes" }
  | { tipo: "avisos" }
  | { tipo: "falta"; nome: string }
  | { tipo: "gerar" }
  | { tipo: "ajuda" };

export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function interpretarComando(texto: string): Comando {
  const t = normalizar(texto);
  const [palavra] = t.split(" ");
  switch (palavra) {
    case "escala":
      return { tipo: "escala" };
    case "mes":
      return { tipo: "mes" };
    case "avisos":
    case "aviso":
      return { tipo: "avisos" };
    case "gerar":
      return { tipo: "gerar" };
    case "falta": {
      // Mantém o nome como foi digitado (sem o comando), para mostrar na resposta.
      const nome = texto.trim().replace(/^\S+\s*/, "").trim();
      return nome ? { tipo: "falta", nome } : { tipo: "ajuda" };
    }
    default:
      return { tipo: "ajuda" };
  }
}

export const TEXTO_AJUDA = [
  "Comandos:",
  "• *escala*: escala do próximo domingo",
  "• *mês*: escala do mês",
  "• *avisos*: avisos e eventos da semana",
  "• *falta Nome*: troca a pessoa pelo backup",
  "• *gerar*: gera a escala dos próximos meses",
].join("\n");
