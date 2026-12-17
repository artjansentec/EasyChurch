import { describe, expect, it } from "vitest";
import { gerarEscala, textoWhatsApp, type Funcao, type Pessoa } from "../lib/escala";

const funcoes: Funcao[] = [
  { id: "leitura", nome: "Leitura", vagas: 1 },
  { id: "ceia", nome: "Ceia", vagas: 1 },
  { id: "mensagem", nome: "Mensagem", vagas: 1 },
];

const p = (id: string, preferencias: Pessoa["preferencias"], indisponivel?: string[]): Pessoa => ({
  id,
  nome: id,
  preferencias,
  indisponivel,
});

describe("gerarEscala", () => {
  it("nunca escala quem marcou 'nunca'", () => {
    const pessoas = [p("ana", { leitura: "nunca", ceia: "gosta" }), p("bia", { leitura: "pode" })];
    const r = gerarEscala({ domingos: ["2026-12-20"], funcoes: funcoes.slice(0, 1), pessoas, seed: 1 });
    expect(r[0].pessoaId).toBe("bia");
  });

  it("respeita datas indisponíveis", () => {
    const pessoas = [p("ana", { leitura: "gosta" }, ["2026-12-20"]), p("bia", { leitura: "pode" })];
    const r = gerarEscala({ domingos: ["2026-12-20"], funcoes: funcoes.slice(0, 1), pessoas, seed: 1 });
    expect(r[0].pessoaId).toBe("bia");
    expect(r[0].backupId).toBeNull();
  });

  it("prioriza quem 'gosta' e usa o 2º colocado como backup", () => {
    const pessoas = [p("ana", { leitura: "pode" }), p("bia", { leitura: "gosta" })];
    const r = gerarEscala({ domingos: ["2026-12-20"], funcoes: funcoes.slice(0, 1), pessoas, seed: 7 });
    expect(r[0]).toMatchObject({ pessoaId: "bia", backupId: "ana" });
  });

  it("distribui a carga entre domingos", () => {
    const pessoas = [p("ana", { leitura: "gosta" }), p("bia", { leitura: "gosta" })];
    const domingos = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"];
    const r = gerarEscala({ domingos, funcoes: funcoes.slice(0, 1), pessoas, seed: 3 });
    const conta = (id: string) => r.filter((e) => e.pessoaId === id).length;
    expect(conta("ana")).toBe(2);
    expect(conta("bia")).toBe(2);
  });

  it("considera o histórico de quem serviu recentemente", () => {
    const pessoas = [p("ana", { leitura: "gosta" }), p("bia", { leitura: "gosta" })];
    const r = gerarEscala({ domingos: ["2026-12-20"], funcoes: funcoes.slice(0, 1), pessoas, historico: { ana: 5 }, seed: 1 });
    expect(r[0].pessoaId).toBe("bia");
  });

  it("só acumula duas funções no dia quando a combinação é permitida", () => {
    const pessoas = [p("ana", { leitura: "gosta", ceia: "gosta", mensagem: "gosta" })];
    const r = gerarEscala({
      domingos: ["2026-12-20"],
      funcoes,
      pessoas,
      combinacoes: [["leitura", "ceia"]],
      seed: 1,
    });
    expect(r.map((e) => e.pessoaId)).toEqual(["ana", "ana", null]);
  });

  it("prefere uma função por pessoa antes de combinar", () => {
    const pessoas = [p("ana", { leitura: "gosta", ceia: "gosta" }), p("bia", { ceia: "pode" })];
    const r = gerarEscala({
      domingos: ["2026-12-20"],
      funcoes: funcoes.slice(0, 2),
      pessoas,
      combinacoes: [["leitura", "ceia"]],
      seed: 1,
    });
    expect(r.map((e) => e.pessoaId)).toEqual(["ana", "bia"]);
  });

  it("é reprodutível com a mesma seed", () => {
    const pessoas = ["a", "b", "c", "d"].map((id) => p(id, { leitura: "gosta" }));
    const args = { domingos: ["2026-12-20"], funcoes: funcoes.slice(0, 1), pessoas, seed: 42 };
    expect(gerarEscala(args)).toEqual(gerarEscala(args));
  });
});

describe("textoWhatsApp", () => {
  it("formata data e funções", () => {
    const t = textoWhatsApp("2026-12-20", [{ funcao: "Ajudantes", nomes: ["Tiago", "Simão"] }]);
    expect(t).toContain("Escala de Domingo — 20/12/2026");
    expect(t).toContain("*Ajudantes:* Tiago e Simão");
  });
});
