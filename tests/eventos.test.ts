import { describe, expect, it } from "vitest";
import { chamadaDoEvento, periodoDoEvento, quandoDoEvento, rotuloDoTipo, textoDoEvento, TIPOS_EVENTO } from "@/lib/eventos";

describe("tipos de evento", () => {
  it("chamada do banner vem do tipo; sem tipo ou 'outro' é Evento especial", () => {
    expect(chamadaDoEvento("jovens")).toBe("Liga de jovens");
    expect(chamadaDoEvento("acampamento")).toBe("Acampamento");
    expect(chamadaDoEvento("evento")).toBe("Evento especial");
    expect(chamadaDoEvento(null)).toBe("Evento especial");
    expect(chamadaDoEvento("qualquer")).toBe("Evento especial");
    expect(TIPOS_EVENTO).not.toContain("culto");
    expect(rotuloDoTipo("evento")).toBe("Outro evento");
  });

  it("texto para o WhatsApp não repete o tipo que já está no título", () => {
    const t = textoDoEvento({ titulo: "Bazar de Natal", tipo: "bazar", quando: "20/12 às 15h", local: "Salão" });
    expect(t).toContain("*Bazar de Natal*");
    expect(t).toContain("📍 Salão");
    expect(textoDoEvento({ titulo: "Encontro", tipo: "jovens", quando: "16/01 às 19h" })).toContain("*Liga de jovens: Encontro*");
  });

  it("eventos de vários dias mostram o período", () => {
    expect(periodoDoEvento("2027-01-16")).toBe("16/01");
    expect(periodoDoEvento("2027-01-16", "2027-01-16")).toBe("16/01");
    expect(periodoDoEvento("2027-01-16", "2027-01-18")).toBe("16 a 18/01");
    expect(periodoDoEvento("2026-12-30", "2027-01-02")).toBe("30/12 a 02/01");
    expect(quandoDoEvento("2027-01-16", "19h")).toBe("16/01 às 19h");
    expect(quandoDoEvento("2027-01-16", "19h", "2027-01-18")).toBe("16 a 18/01 · início 19h");
    expect(textoDoEvento({ titulo: "Acampamento 2027", tipo: "acampamento", quando: quandoDoEvento("2027-01-16", "19h", "2027-01-18") })).toContain(
      "🗓️ 16 a 18/01 · início 19h",
    );
  });
});
