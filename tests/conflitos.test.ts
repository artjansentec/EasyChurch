import { describe, expect, it } from "vitest";
import { conflitosDeIndisponibilidade, indisponivelEm, quemNaoPodeEm } from "@/domain/escala/conflitos";
import type { Escalacao } from "@/domain/tipos";

const vaga = (data: string, funcaoId: number, pessoaId: number | null): Escalacao => ({
  data,
  funcaoId,
  vaga: 1,
  pessoaId,
  backupPessoaId: null,
  origem: "auto",
  travada: false,
});

describe("conflito com data indisponível", () => {
  const indisp = [{ pessoaId: 7, inicio: "2027-01-10", fim: "2027-01-17" }];

  it("dia dentro do período (inclusive as pontas)", () => {
    expect(indisponivelEm(indisp, 7, "2027-01-10")).toBe(true);
    expect(indisponivelEm(indisp, 7, "2027-01-17")).toBe(true);
    expect(indisponivelEm(indisp, 7, "2027-01-24")).toBe(false);
    expect(indisponivelEm(indisp, 8, "2027-01-10")).toBe(false);
    expect(indisponivelEm(indisp, null, "2027-01-10")).toBe(false);
  });

  it("acha só as vagas da pessoa nos dias marcados, sem contar a Oferta junto com a Ceia", () => {
    const esc = [vaga("2027-01-10", 1, 7), vaga("2027-01-10", 5, 7), vaga("2027-01-10", 6, 7), vaga("2027-01-24", 1, 7), vaga("2027-01-10", 2, 3)];
    const r = conflitosDeIndisponibilidade(esc, indisp, new Set([6]));
    expect(r.map((e) => `${e.data}:${e.funcaoId}`)).toEqual(["2027-01-10:1", "2027-01-10:5"]);
  });
});

describe("quemNaoPodeEm (calendário da Agenda)", () => {
  const lista = [
    { pessoaId: 2, nome: "Bruno", inicio: "2027-01-01", fim: "2027-01-31" },
    { pessoaId: 1, nome: "Ana", inicio: "2027-01-10", fim: "2027-01-10" },
    { pessoaId: 2, nome: "Bruno", inicio: "2027-01-05", fim: "2027-01-12" },
    { pessoaId: 3, nome: "Carla", inicio: "2027-02-01", fim: "2027-02-07" },
  ];

  it("lista quem não pode no dia, sem repetir e em ordem alfabética", () => {
    expect(quemNaoPodeEm(lista, "2027-01-10").map((p) => p.nome)).toEqual(["Ana", "Bruno"]);
  });

  it("conta o primeiro e o último dia do período", () => {
    expect(quemNaoPodeEm(lista, "2027-02-01").map((p) => p.nome)).toEqual(["Carla"]);
    expect(quemNaoPodeEm(lista, "2027-02-07").map((p) => p.nome)).toEqual(["Carla"]);
    expect(quemNaoPodeEm(lista, "2027-02-08")).toEqual([]);
  });
});
