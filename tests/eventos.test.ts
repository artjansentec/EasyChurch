import { describe, expect, it } from "vitest";
import { chamadaDoEvento, rotuloDoTipo, textoDoEvento, TIPOS_EVENTO } from "@/lib/eventos";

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
    const t = textoDoEvento({ titulo: "Bazar de Natal", tipo: "bazar", dia: "20/12", hora: "15h", local: "Salão" });
    expect(t).toContain("*Bazar de Natal*");
    expect(t).toContain("📍 Salão");
    expect(textoDoEvento({ titulo: "Encontro", tipo: "jovens", dia: "16/01", hora: "19h" })).toContain("*Liga de jovens: Encontro*");
  });
});
