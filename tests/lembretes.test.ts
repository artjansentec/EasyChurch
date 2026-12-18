import { describe, expect, it } from "vitest";
import { type Escalado, limiteAtual, planejarLembretes } from "@/domain/lembretes/planejar";

const base = { escalados: [], eventos: [], pessoas: [], coordenadores: [], vagas: [] };
const esc = (data: string, slug = "leitura", email: string | null = "ana@x.com"): Escalado => ({
  data,
  funcaoSlug: slug,
  funcao: slug === "mensagem" ? "Mensagem" : "Leitura",
  emoji: "📜",
  nome: "Ana",
  email,
});

describe("limiteAtual", () => {
  it("escolhe o menor limite já alcançado", () => {
    expect(limiteAtual(61, [60, 30])).toBeNull();
    expect(limiteAtual(60, [60, 30])).toBe(60);
    expect(limiteAtual(45, [60, 30])).toBe(60);
    expect(limiteAtual(30, [60, 30])).toBe(30);
    expect(limiteAtual(5, [30, 14, 7, 1])).toBe(7);
    expect(limiteAtual(0, [30, 14, 7, 1])).toBeNull();
  });
});

describe("planejarLembretes", () => {
  it("resumo do mês só a partir do dia 25, um por pessoa, com todas as datas", () => {
    const escalados = [esc("2027-02-07"), esc("2027-02-21"), esc("2027-03-07"), esc("2027-02-14", "leitura", null)];
    expect(planejarLembretes({ ...base, hoje: "2027-01-24", escalados })).toEqual([]);
    const r = planejarLembretes({ ...base, hoje: "2027-01-25", escalados });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ tipo: "resumo_mes", referencia: "2027-02", para: "ana@x.com" });
    expect(r[0].texto).toContain("07/02");
    expect(r[0].texto).toContain("21/02");
    expect(r[0].texto).not.toContain("07/03");
  });

  it("Mensagem: avisa a 60 e a 30 dias, com referência estável", () => {
    const escalados = [esc("2027-04-04", "mensagem")];
    expect(planejarLembretes({ ...base, hoje: "2027-02-02", escalados })).toEqual([]); // 61 dias
    const a60 = planejarLembretes({ ...base, hoje: "2027-02-03", escalados });
    expect(a60.map((e) => e.referencia)).toEqual(["2027-04-04:60"]);
    const a40 = planejarLembretes({ ...base, hoje: "2027-02-23", escalados });
    expect(a40.map((e) => e.referencia)).toEqual(["2027-04-04:60"]); // mesmo envio: não repete
    const a30 = planejarLembretes({ ...base, hoje: "2027-03-05", escalados });
    expect(a30.map((e) => e.referencia)).toEqual(["2027-04-04:30"]);
  });

  it("evento avisa todas as pessoas com e-mail", () => {
    const r = planejarLembretes({
      ...base,
      hoje: "2027-12-17",
      eventos: [{ id: 3, titulo: "Culto de Natal", data: "2027-12-24", hora: "20h", local: null }],
      pessoas: [
        { nome: "Ana", email: "ana@x.com" },
        { nome: "Bia", email: "Bia@X.com" },
      ],
    });
    expect(r.map((e) => [e.referencia, e.para])).toEqual([
      ["3:7", "ana@x.com"],
      ["3:7", "bia@x.com"],
    ]);
  });

  it("vaga vazia avisa os coordenadores; escala não gerada também", () => {
    const r = planejarLembretes({
      ...base,
      hoje: "2027-01-01",
      coordenadores: [{ nome: "Coord", email: "c@x.com" }],
      vagas: [
        { data: "2027-01-10", faltando: ["Leitura"] },
        { data: "2027-01-31", faltando: [] },
        { data: "2027-02-28", faltando: [] },
      ],
    });
    expect(r.map((e) => e.referencia)).toEqual(["2027-01-10:14", "2027-01-31:30"]);
    expect(r[1].texto).toContain("ainda não foi gerada");
  });

  it("ignora domingos que já passaram", () => {
    const r = planejarLembretes({ ...base, hoje: "2027-01-26", escalados: [esc("2027-01-03")] });
    expect(r).toEqual([]);
  });
});
