// CSV para abrir no Excel em português e no Google Planilhas: ";" como separador,
// UTF-8 com BOM (acentos certos no Excel) e quebra de linha CRLF.

const fmtData = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function celula(v: unknown): string {
  let s: string;
  if (v === null || v === undefined) s = "";
  else if (v instanceof Date) s = fmtData.format(v);
  else if (typeof v === "boolean") s = v ? "sim" : "não";
  else s = String(v);
  // Texto que começa com = + - @ vira fórmula no Excel: um apóstrofo na frente impede.
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?$/.test(s)) s = `'${s}`;
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Linhas de objetos → CSV; as colunas vêm de `colunas` (na ordem) ou das chaves do primeiro objeto. */
export function paraCsv(linhas: Record<string, unknown>[], colunas?: string[]): string {
  const cab = colunas ?? (linhas[0] ? Object.keys(linhas[0]) : []);
  const corpo = linhas.map((l) => cab.map((c) => celula(l[c])).join(";"));
  return "\uFEFF" + [cab.map(celula).join(";"), ...corpo].join("\r\n") + "\r\n";
}
