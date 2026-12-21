import { describe, expect, it } from "vitest";
import { datasDaRepeticao, deslocar, MAX_REPETICOES, rotuloDaRepeticao } from "@/lib/repeticao";

describe("eventos que se repetem", () => {
  it("toda semana e a cada 15 dias, até a data final", () => {
    expect(datasDaRepeticao("2027-01-02", "semanal", "2027-01-23")).toEqual(["2027-01-02", "2027-01-09", "2027-01-16", "2027-01-23"]);
    expect(datasDaRepeticao("2027-01-02", "quinzenal", "2027-01-31")).toEqual(["2027-01-02", "2027-01-16", "2027-01-30"]);
  });

  it("sem fim, repete por um ano", () => {
    const d = datasDaRepeticao("2027-01-02", "semanal");
    expect(d[0]).toBe("2027-01-02");
    expect(d.at(-1)).toBe("2028-01-01");
    expect(d).toHaveLength(53);
    expect(datasDaRepeticao("2027-01-15", "mensal")).toHaveLength(12);
  });

  it("todo mês no mesmo dia pula os meses sem esse dia", () => {
    expect(datasDaRepeticao("2027-01-31", "mensal", "2027-05-31")).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"]);
  });

  it("1º sábado do mês e último domingo do mês", () => {
    // 02/01/2027 é o 1º sábado.
    expect(datasDaRepeticao("2027-01-02", "mensal-semana", "2027-04-30")).toEqual(["2027-01-02", "2027-02-06", "2027-03-06", "2027-04-03"]);
    // 31/01/2027 é o último domingo.
    expect(datasDaRepeticao("2027-01-31", "mensal-semana", "2027-03-31")).toEqual(["2027-01-31", "2027-02-28", "2027-03-28"]);
  });

  it("rótulos", () => {
    expect(rotuloDaRepeticao("semanal", "2027-01-02")).toBe("Toda semana (sábado)");
    expect(rotuloDaRepeticao("mensal-semana", "2027-01-02")).toBe("Todo 1º sábado do mês");
    expect(rotuloDaRepeticao("mensal-semana", "2027-01-31")).toBe("Último domingo do mês");
    expect(rotuloDaRepeticao("mensal", "2027-01-09")).toBe("Todo mês no dia 9");
  });

  it("limite de repetições e deslocamento", () => {
    expect(datasDaRepeticao("2027-01-01", "semanal", "2030-01-01")).toHaveLength(MAX_REPETICOES);
    expect(deslocar("2027-01-16", "2027-01-02", "2027-01-03")).toBe("2027-01-17");
  });
});
