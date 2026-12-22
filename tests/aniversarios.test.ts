import { describe, expect, it } from "vitest";
import { aniversariantesDoMes, aniversarioBR, aniversarioValido, textoAniversariantes } from "@/lib/aniversarios";

const p = (nome: string, aniversario: string | null, visitante = false) => ({ nome, apelido: nome, aniversario, visitante });

describe("aniversariantes", () => {
  it("valida dia e mês, sem ano", () => {
    expect(aniversarioValido("01-05")).toBe(true);
    expect(aniversarioValido("02-29")).toBe(true);
    expect(aniversarioValido("02-30")).toBe(false);
    expect(aniversarioValido("13-01")).toBe(false);
    expect(aniversarioValido("1-5")).toBe(false);
    expect(aniversarioBR("01-05")).toBe("05/01");
  });

  it("lista do mês por dia, sem visitantes nem quem não preencheu", () => {
    const lista = aniversariantesDoMes([p("Lucas", "01-20"), p("Ana", "01-05"), p("Bia", null), p("Visita", "01-02", true), p("Davi", "02-01")], 1);
    expect(lista.map((x) => x.nome)).toEqual(["Ana", "Lucas"]);
    expect(textoAniversariantes(1, lista)).toBe(
      "🎂 *Aniversariantes de janeiro*\n\n🎉 05 · Ana\n🎉 20 · Lucas\n\nParabéns! Que o Senhor abençoe a vida de cada um de vocês com saúde, paz e alegria. 🙏",
    );
  });
});
