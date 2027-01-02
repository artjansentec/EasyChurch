import { describe, expect, it } from "vitest";
import { domingosEntre } from "@/domain/datas";
import { HistoricoCarga } from "@/domain/escala/carga";
import { avaliarEdicao } from "@/domain/escala/editar";
import { gerarEscala } from "@/domain/escala/gerar";
import { agruparFuncoes, aplicarJuntas, ceiaOfertaJuntas, grupoDa, mapaSeguidoras } from "@/domain/escala/juntas";
import { opcoesDeTroca, substituir } from "@/domain/escala/substituir";
import { contexto, F, FUNCOES, igrejaCompleta } from "./fixtures";

// REGRAS.md, seção 1: quem faz a Ceia faz a Oferta no mesmo domingo.
const DOMINGO = "2027-01-03";

function montar(ctx: ReturnType<typeof igrejaCompleta>) {
  const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
  return escalacoes.map((e, i) => ({ ...e, id: i + 1 }));
}

describe("Ceia e Oferta juntas", () => {
  it("agrupa as funções numa linha só, na ordem da escala", () => {
    const grupos = agruparFuncoes(FUNCOES);
    expect(grupos).toHaveLength(7);
    expect(grupos.map((g) => g.nome)).toContain("Ceia e Oferta");
    expect(grupoDa(FUNCOES, F.oferta)?.ids).toEqual([F.ceia, F.oferta]);
  });

  it("a geração põe a mesma pessoa e o mesmo backup em todos os domingos", () => {
    const ctx = igrejaCompleta();
    const datas = domingosEntre("2027-01-01", "2027-03-31");
    const { escalacoes } = gerarEscala({ datas, contexto: ctx, existentes: [], historico: [] });
    for (const data of datas) {
      const ceia = escalacoes.find((e) => e.data === data && e.funcaoId === F.ceia)!;
      const oferta = escalacoes.find((e) => e.data === data && e.funcaoId === F.oferta)!;
      expect(ceia.pessoaId).not.toBeNull();
      expect(oferta.pessoaId).toBe(ceia.pessoaId);
      expect(oferta.backupPessoaId).toBe(ceia.backupPessoaId);
    }
  });

  it("Ceia e Oferta contam como uma função: dá para somar a Leitura (combinação rara)", () => {
    const ctx = contexto({ Joao: { ceia: "gosta", oferta: "gosta", leitura: "gosta" } });
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const doJoao = escalacoes.filter((e) => e.pessoaId === ctx.id("Joao")).map((e) => e.funcaoId);
    expect(doJoao.sort()).toEqual([F.ceia, F.oferta, F.leitura].sort());
  });

  it("a carga da Oferta não pesa duas vezes no equilíbrio", () => {
    const historico = [
      { data: "2026-12-27", funcaoId: F.ceia, pessoaId: 1 },
      { data: "2026-12-27", funcaoId: F.oferta, pessoaId: 1 },
    ];
    const carga = new HistoricoCarga(historico, new Set([F.oferta])).carga(1, F.leitura, DOMINGO, 8);
    expect(carga.total).toBe(1);
  });

  it("se só a Oferta foi travada, a Ceia fica com a mesma pessoa", () => {
    const ctx = igrejaCompleta();
    const travada = {
      data: DOMINGO,
      funcaoId: F.oferta,
      vaga: 1,
      pessoaId: ctx.id("Edu"),
      backupPessoaId: null,
      origem: "manual" as const,
      travada: true,
    };
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [travada], historico: [] });
    expect(escalacoes.filter((e) => e.funcaoId === F.ceia)).toHaveLength(1);
    expect(escalacoes.find((e) => e.funcaoId === F.ceia)!.pessoaId).toBe(ctx.id("Edu"));
  });

  it("falta na Oferta troca as duas funções pela mesma pessoa", () => {
    const ctx = igrejaCompleta();
    const doDia = montar(ctx);
    const ceia = doDia.find((e) => e.funcaoId === F.ceia)!;
    const oferta = doDia.find((e) => e.funcaoId === F.oferta)!;
    const saiu = ceia.pessoaId!;
    ctx.indisponibilidades.push({ pessoaId: saiu, inicio: DOMINGO, fim: DOMINGO });

    const r = substituir({ escalacao: oferta, doDia, contexto: ctx, historico: [] });

    expect(r.saiu).toBe(saiu);
    expect(r.atualizada.id).toBe(ceia.id);
    expect(r.entrou).toBe(ceia.backupPessoaId);
    expect(r.juntas).toHaveLength(1);
    expect(r.juntas[0]).toMatchObject({
      id: oferta.id,
      pessoaId: r.entrou,
      backupPessoaId: r.atualizada.backupPessoaId,
      origem: "substituicao",
      travada: true,
    });
  });

  it("as opções de troca da Oferta são as da Ceia", () => {
    const ctx = igrejaCompleta();
    const doDia = montar(ctx);
    const ceia = doDia.find((e) => e.funcaoId === F.ceia)!;
    const oferta = doDia.find((e) => e.funcaoId === F.oferta)!;
    const daCeia = opcoesDeTroca({ escalacao: ceia, doDia, contexto: ctx, historico: [] });
    const daOferta = opcoesDeTroca({ escalacao: oferta, doDia, contexto: ctx, historico: [] });
    expect(daOferta).toEqual(daCeia);
  });

  it("editar a Ceia para quem já está na Oferta não acusa conflito", () => {
    const ctx = igrejaCompleta();
    const doDia = montar(ctx);
    const ceia = doDia.find((e) => e.funcaoId === F.ceia)!;
    const alertas = avaliarEdicao({ escalacao: ceia, novaPessoaId: ceia.pessoaId!, doDia, contexto: ctx });
    expect(alertas).toEqual([]);
  });
});

describe("Ceia e Oferta separadas (configuração desligada)", () => {
  it("a configuração vem ligada por padrão; só \"0\" desliga", () => {
    expect(ceiaOfertaJuntas(undefined)).toBe(true);
    expect(ceiaOfertaJuntas("1")).toBe(true);
    expect(ceiaOfertaJuntas("0")).toBe(false);
  });

  it("desligada, cada uma é uma função com linha própria", () => {
    const separadas = aplicarJuntas(FUNCOES, false);
    expect(mapaSeguidoras(separadas).size).toBe(0);
    expect(agruparFuncoes(separadas)).toHaveLength(8);
    expect(grupoDa(separadas, F.oferta)?.nome).toBe("Oferta");
    // Ligar de novo volta a juntar.
    expect(mapaSeguidoras(aplicarJuntas(separadas, true)).get(F.oferta)).toBe(F.ceia);
  });

  it("a geração escala pessoas diferentes na Ceia e na Oferta quando há gente", () => {
    const ctx = { ...igrejaCompleta(), funcoes: aplicarJuntas(FUNCOES, false) };
    const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
    const ceia = escalacoes.find((e) => e.funcaoId === F.ceia)!;
    const oferta = escalacoes.find((e) => e.funcaoId === F.oferta)!;
    expect(ceia.pessoaId).not.toBeNull();
    expect(oferta.pessoaId).not.toBeNull();
    expect(oferta.pessoaId).not.toBe(ceia.pessoaId);
  });
});
