import { describe, expect, it } from "vitest";
import { domingosEntre } from "@/domain/datas";
import { gerarEscala } from "@/domain/escala/gerar";
import type { Escalacao } from "@/domain/tipos";
import { contexto, F, igrejaCompleta } from "./fixtures";

const DOMINGO = "2027-01-03";

describe("gerarEscala", () => {
  it("preenche todas as vagas, uma função por pessoa (Ceia e Oferta juntas), respeitando o 'nunca'", () => {
    const ctx = igrejaCompleta();
    const { escalacoes, alertas } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });

    expect(escalacoes).toHaveLength(9); // 8 funções, Ajudantes com 2 vagas
    expect(alertas.filter((a) => a.tipo === "vaga_vazia")).toHaveLength(0);
    expect(alertas.filter((a) => a.tipo === "combinacao_usada")).toHaveLength(0);

    const titulares = escalacoes.map((e) => e.pessoaId);
    expect(new Set(titulares).size).toBe(8); // quem faz a Ceia faz a Oferta
    const ceia = escalacoes.find((e) => e.funcaoId === F.ceia)!;
    const oferta = escalacoes.find((e) => e.funcaoId === F.oferta)!;
    expect(oferta.pessoaId).toBe(ceia.pessoaId);
    expect(oferta.backupPessoaId).toBe(ceia.backupPessoaId);
    for (const e of escalacoes) {
      const pref = ctx.preferencias.find((p) => p.pessoaId === e.pessoaId && p.funcaoId === e.funcaoId);
      expect(pref, `pessoa ${e.pessoaId} sem preferência na função ${e.funcaoId}`).toBeDefined();
    }
  });

  it("não escala quem está indisponível", () => {
    const ctx = igrejaCompleta();
    ctx.indisponibilidades.push({ pessoaId: ctx.id("Washington"), inicio: "2027-01-01", fim: "2027-01-10" });
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const canticos = escalacoes.find((e) => e.funcaoId === F.canticos)!;
    expect(canticos.pessoaId).toBe(ctx.id("Dani"));
    expect(escalacoes.some((e) => e.pessoaId === ctx.id("Washington") || e.backupPessoaId === ctx.id("Washington"))).toBe(false);
  });

  it("equilibra a carga entre quem gosta da mesma função", () => {
    const ctx = igrejaCompleta();
    const datas = domingosEntre("2027-01-01", "2027-02-28"); // 9 domingos
    const { escalacoes } = gerarEscala({ datas, contexto: ctx, existentes: [], historico: [] });
    const canticos = escalacoes.filter((e) => e.funcaoId === F.canticos);
    const w = canticos.filter((e) => e.pessoaId === ctx.id("Washington")).length;
    const d = canticos.filter((e) => e.pessoaId === ctx.id("Dani")).length;
    expect(w + d).toBe(9);
    expect(Math.abs(w - d)).toBeLessThanOrEqual(1);
  });

  it("prefere quem marcou 'gosta' a quem marcou 'pode'", () => {
    const ctx = contexto({ A: { leitura: "pode" }, B: { leitura: "gosta" } });
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const leitura = escalacoes.find((e) => e.funcaoId === F.leitura)!;
    expect(leitura.pessoaId).toBe(ctx.id("B"));
    expect(leitura.backupPessoaId).toBe(ctx.id("A"));
  });

  it("usa combinação permitida só quando falta gente", () => {
    const ctx = contexto({ Joao: { ceia: "gosta", leitura: "gosta" } });
    const { escalacoes, alertas } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    expect(escalacoes.find((e) => e.funcaoId === F.ceia)!.pessoaId).toBe(ctx.id("Joao"));
    expect(escalacoes.find((e) => e.funcaoId === F.leitura)!.pessoaId).toBe(ctx.id("Joao"));
    expect(alertas).toContainEqual(expect.objectContaining({ tipo: "combinacao_usada", detalhe: "rara" }));
  });

  it("para juntar Leitura, prefere quem está nos Ajudantes (comum) a quem está na Ceia e Oferta (rara)", () => {
    const ctx = contexto({
      Ana: { ceia: "gosta", oferta: "gosta", leitura: "gosta" },
      Bia: { ajudantes: "gosta", leitura: "pode" },
      Caio: { ajudantes: "gosta" },
    });
    const { escalacoes, alertas } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const leitura = escalacoes.find((e) => e.funcaoId === F.leitura)!;
    expect(leitura.pessoaId).toBe(ctx.id("Bia"));
    expect(escalacoes.find((e) => e.funcaoId === F.ceia)!.pessoaId).toBe(ctx.id("Ana"));
    expect(alertas).toContainEqual(expect.objectContaining({ tipo: "combinacao_usada", detalhe: "comum" }));
  });

  it("não junta Mensagem com outra função fora das combinações", () => {
    const ctx = contexto({ Jairo: { mensagem: "gosta", ceia: "gosta" } });
    const { escalacoes, alertas } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const comJairo = escalacoes.filter((e) => e.pessoaId === ctx.id("Jairo") && e.funcaoId !== F.oferta);
    expect(comJairo).toHaveLength(1);
    expect(alertas.filter((a) => a.tipo === "vaga_vazia").length).toBeGreaterThan(0);
  });

  it("nunca põe a mesma pessoa nas duas vagas de Ajudantes", () => {
    const ctx = contexto({ Tiago: { ajudantes: "gosta" } });
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const ajud = escalacoes.filter((e) => e.funcaoId === F.ajudantes);
    expect(ajud.map((e) => e.pessoaId)).toEqual([ctx.id("Tiago"), null]);
  });

  it("mantém as vagas travadas e conta a pessoa travada como ocupada", () => {
    const ctx = igrejaCompleta();
    const travada: Escalacao = {
      id: 99,
      data: DOMINGO,
      funcaoId: F.canticos,
      vaga: 1,
      pessoaId: ctx.id("Bruno"),
      backupPessoaId: null,
      origem: "manual",
      travada: true,
    };
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [travada], historico: [] });
    const canticos = escalacoes.find((e) => e.funcaoId === F.canticos)!;
    expect(canticos.id).toBe(99);
    expect(canticos.pessoaId).toBe(ctx.id("Bruno"));
    expect(canticos.backupPessoaId).not.toBeNull();
    expect(escalacoes.find((e) => e.funcaoId === F.abertura)!.pessoaId).not.toBe(ctx.id("Bruno"));
  });

  it("escolhe backup que não é o titular e, se possível, está livre no dia", () => {
    const ctx = igrejaCompleta();
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const titulares = new Set(escalacoes.map((e) => e.pessoaId));
    for (const e of escalacoes) {
      expect(e.backupPessoaId).not.toBe(e.pessoaId);
    }
    const livres = escalacoes.filter((e) => e.backupPessoaId !== null && !titulares.has(e.backupPessoaId));
    expect(livres.length).toBeGreaterThan(0);
  });

  it("é reproduzível com a mesma semente", () => {
    const ctx = igrejaCompleta();
    const datas = domingosEntre("2027-01-01", "2027-03-31");
    const a = gerarEscala({ datas, contexto: ctx, existentes: [], historico: [], opcoes: { semente: 42 } });
    const b = gerarEscala({ datas, contexto: ctx, existentes: [], historico: [], opcoes: { semente: 42 } });
    expect(a).toEqual(b);
  });
});
