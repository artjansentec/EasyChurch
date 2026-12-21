import { describe, expect, it } from "vitest";
import { chaveValida, proximosAvisos, textoDoLembrete } from "@/lib/avisos";

describe("próximos avisos", () => {
  const lista = proximosAvisos({
    hoje: "2027-01-05",
    escala: { data: "2027-01-10", pronto: true },
    eventos: [{ id: 4, titulo: "Acampamento", dia: "2027-01-12", hora: "19h" }],
    lembretes: [30, 14, 7, 1],
  });

  it("a escala primeiro e só os lembretes que ainda vão acontecer", () => {
    expect(lista.map((a) => `${a.data} ${a.chave}`)).toEqual([
      "2027-01-05 escala:2027-01-10",
      "2027-01-05 ev:4:7",
      "2027-01-11 ev:4:1",
      "2027-01-12 ev:4:0",
    ]);
    expect(lista[3].texto).toBe("Acampamento · hoje às 19h");
  });

  it("texto do lembrete", () => {
    expect(textoDoLembrete(7, "📣 *Acampamento*")).toBe("⏳ *Faltam 7 dias!*\n\n📣 *Acampamento*");
    expect(textoDoLembrete(0, "x").startsWith("🔔 *É hoje!*")).toBe(true);
  });

  it("só aceita chaves conhecidas", () => {
    expect(chaveValida("escala:2027-01-10")).toBe(true);
    expect(chaveValida("ev:4:7")).toBe(true);
    expect(chaveValida("qualquer coisa")).toBe(false);
    expect(chaveValida("ev:4:7; drop")).toBe(false);
  });
});
