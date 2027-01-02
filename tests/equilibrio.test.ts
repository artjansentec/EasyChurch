import { describe, expect, it } from "vitest";
import { calcularEquilibrio } from "@/domain/escala/equilibrio";
import type { Escalacao, Funcao, Pessoa } from "@/domain/tipos";

const f = (id: number, slug: string): Funcao => ({ id, slug, nome: slug, emoji: "", qtdPorDomingo: 1, ordem: id });
const funcoes = [f(1, "abertura"), f(2, "ceia"), { ...f(3, "oferta"), segue: 2 }, f(4, "leitura")];
const p = (id: number, extra: Partial<Pessoa> = {}): Pessoa => ({ id, nome: `P${id}`, apelido: `P${id}`, ativo: true, ...extra });
const e = (data: string, funcaoId: number, pessoaId: number, backupPessoaId: number | null = null): Escalacao => ({
  data, funcaoId, vaga: 1, pessoaId, backupPessoaId, origem: "auto", travada: false,
});

describe("relatório de equilíbrio", () => {
  it("conta por função, com Ceia e Oferta como uma só, e os backups", () => {
    const esc = [e("2027-01-03", 1, 1, 2), e("2027-01-03", 2, 2), e("2027-01-03", 3, 2), e("2027-01-10", 1, 1), e("2027-01-10", 4, 3, 1)];
    const { linhas, grupos } = calcularEquilibrio(esc, funcoes, [p(1), p(2), p(3)]);
    expect(grupos.map((g) => g.nome)).toContain("ceia e oferta");
    const de = (id: number) => linhas.find((l) => l.pessoa.id === id)!;
    expect(de(1)).toMatchObject({ total: 2, backups: 1, porFuncao: { 1: 2 } });
    expect(de(2)).toMatchObject({ total: 1, backups: 1, porFuncao: { 2: 1 } });
    expect(linhas[0].pessoa.id).toBe(1);
  });

  it("destaca quem está muito acima ou abaixo da média; visitante fica de fora", () => {
    const esc = [...Array(6)].map((_, i) => e(`2027-0${1 + Math.floor(i / 4)}-0${1 + (i % 4)}`, 1, 1)).concat([e("2027-01-03", 4, 2), e("2027-01-10", 4, 2), e("2027-01-17", 4, 9)]);
    const { linhas, media } = calcularEquilibrio(esc, funcoes, [p(1), p(2), p(3), p(9, { visitante: true, ativo: false })]);
    expect(media).toBeCloseTo(8 / 3);
    expect(linhas.find((l) => l.pessoa.id === 1)!.destaque).toBe("acima");
    expect(linhas.find((l) => l.pessoa.id === 3)!.destaque).toBe("abaixo");
    expect(linhas.find((l) => l.pessoa.id === 9)).toBeUndefined();
  });

  it("deixa de fora quem não serve em nenhuma função e não foi escalado", () => {
    const prefs = [
      { pessoaId: 1, funcaoId: 1, nivel: "gosta" as const },
      { pessoaId: 2, funcaoId: 1, nivel: "nunca" as const },
    ];
    const { linhas } = calcularEquilibrio([e("2027-01-03", 4, 3)], funcoes, [p(1), p(2), p(3)], prefs);
    expect(linhas.map((l) => l.pessoa.id).sort()).toEqual([1, 3]);
  });
});
