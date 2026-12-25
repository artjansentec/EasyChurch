import { describe, expect, it } from "vitest";
import { gerarEscala } from "@/domain/escala/gerar";
import { substituir } from "@/domain/escala/substituir";
import { contexto, F, igrejaCompleta } from "./fixtures";

const DOMINGO = "2027-01-03";

function montar(ctx: ReturnType<typeof igrejaCompleta>) {
  const { escalacoes } = gerarEscala({ datas: [DOMINGO], contexto: ctx, existentes: [], historico: [] });
  return escalacoes.map((e, i) => ({ ...e, id: i + 1 }));
}

describe("substituir", () => {
  it("o backup previsto assume, a vaga trava e um novo backup é escolhido", () => {
    const ctx = igrejaCompleta();
    const doDia = montar(ctx);
    const vaga = doDia.find((e) => e.funcaoId === F.canticos)!;
    const saiu = vaga.pessoaId!;
    const previsto = vaga.backupPessoaId!;
    ctx.indisponibilidades.push({ pessoaId: saiu, inicio: DOMINGO, fim: DOMINGO });

    const r = substituir({ escalacao: vaga, doDia, contexto: ctx, historico: [] });

    expect(r.entrou).toBe(previsto);
    expect(r.eraBackupPrevisto).toBe(true);
    expect(r.atualizada).toMatchObject({ pessoaId: previsto, origem: "substituicao", travada: true });
    expect(r.atualizada.backupPessoaId).not.toBe(saiu);
    expect(r.atualizada.backupPessoaId).not.toBe(previsto);
  });

  it("se o backup também não puder, escolhe outra pessoa pela regra", () => {
    const ctx = contexto({ A: { leitura: "gosta" }, B: { leitura: "gosta" }, C: { leitura: "pode" } });
    const vaga = {
      id: 1,
      data: DOMINGO,
      funcaoId: F.leitura,
      vaga: 1,
      pessoaId: ctx.id("A"),
      backupPessoaId: ctx.id("B"),
      origem: "auto" as const,
      travada: false,
    };
    ctx.indisponibilidades.push(
      { pessoaId: ctx.id("A"), inicio: DOMINGO, fim: DOMINGO },
      { pessoaId: ctx.id("B"), inicio: DOMINGO, fim: DOMINGO },
    );
    const r = substituir({ escalacao: vaga, doDia: [vaga], contexto: ctx, historico: [] });
    expect(r.entrou).toBe(ctx.id("C"));
    expect(r.eraBackupPrevisto).toBe(false);
    expect(r.alertas).toContainEqual(expect.objectContaining({ tipo: "sem_backup" }));
  });

  it("recalcula o backup das outras vagas em que quem faltou era backup", () => {
    const ctx = contexto({
      A: { leitura: "gosta" },
      B: { ceia: "gosta" },
      C: { leitura: "pode", ceia: "pode" },
      D: { ceia: "pode" },
    });
    const leitura = {
      id: 1, data: DOMINGO, funcaoId: F.leitura, vaga: 1,
      pessoaId: ctx.id("A"), backupPessoaId: ctx.id("C"), origem: "auto" as const, travada: false,
    };
    const ceia = {
      id: 2, data: DOMINGO, funcaoId: F.ceia, vaga: 1,
      pessoaId: ctx.id("B"), backupPessoaId: ctx.id("A"), origem: "auto" as const, travada: false,
    };
    ctx.indisponibilidades.push({ pessoaId: ctx.id("A"), inicio: DOMINGO, fim: DOMINGO });
    const r = substituir({ escalacao: leitura, doDia: [leitura, ceia], contexto: ctx, historico: [] });
    expect(r.entrou).toBe(ctx.id("C"));
    expect(r.outras).toHaveLength(1);
    expect(r.outras[0].backupPessoaId).toBe(ctx.id("D"));
  });

  it("recusa vaga sem titular", () => {
    const ctx = contexto({});
    const vaga = {
      data: DOMINGO, funcaoId: F.leitura, vaga: 1, pessoaId: null,
      backupPessoaId: null, origem: "auto" as const, travada: false,
    };
    expect(() => substituir({ escalacao: vaga, doDia: [vaga], contexto: ctx, historico: [] })).toThrow();
  });
});

describe("opcoesDeTroca e escolha manual", () => {
  it("lista o previsto à parte e deixa o coordenador escolher outra pessoa", async () => {
    const { opcoesDeTroca } = await import("@/domain/escala/substituir");
    const ctx = contexto({ A: { leitura: "gosta" }, B: { leitura: "gosta" }, C: { leitura: "pode" } });
    const vaga = {
      id: 1, data: DOMINGO, funcaoId: F.leitura, vaga: 1,
      pessoaId: ctx.id("A"), backupPessoaId: ctx.id("B"), origem: "auto" as const, travada: false,
    };
    const o = opcoesDeTroca({ escalacao: vaga, doDia: [vaga], contexto: ctx, historico: [] });
    expect(o.previsto?.pessoaId).toBe(ctx.id("B"));
    expect(o.outras.map((x) => x.pessoaId)).toEqual([ctx.id("C")]);

    const r = substituir({ escalacao: vaga, doDia: [vaga], contexto: ctx, historico: [], escolhidoId: ctx.id("C") });
    expect(r.entrou).toBe(ctx.id("C"));
    expect(r.eraBackupPrevisto).toBe(false);
    expect(r.atualizada.backupPessoaId).toBe(ctx.id("B"));
  });
});

describe("opcoesDeBackup", () => {
  it("não oferece o titular, o backup atual, quem não faz a função nem quem está indisponível", async () => {
    const { opcoesDeBackup } = await import("@/domain/escala/substituir");
    const ctx = contexto({
      A: { leitura: "gosta" }, B: { leitura: "gosta" }, C: { leitura: "pode" }, D: { canticos: "gosta" }, E: { leitura: "gosta" },
    });
    ctx.indisponibilidades.push({ pessoaId: ctx.id("E"), inicio: DOMINGO, fim: DOMINGO });
    const vaga = {
      id: 1, data: DOMINGO, funcaoId: F.leitura, vaga: 1,
      pessoaId: ctx.id("A"), backupPessoaId: ctx.id("B"), origem: "auto" as const, travada: false,
    };
    const o = opcoesDeBackup({ escalacao: vaga, doDia: [vaga], contexto: ctx, historico: [] });
    expect(o.map((x) => x.pessoaId)).toEqual([ctx.id("C")]);
    expect(opcoesDeBackup({ escalacao: { ...vaga, pessoaId: null }, doDia: [vaga], contexto: ctx, historico: [] })).toEqual([]);
  });

  it("deixa por último quem já é backup de outra vaga e avisa", async () => {
    const { opcoesDeBackup } = await import("@/domain/escala/substituir");
    const ctx = contexto({
      A: { ajudantes: "gosta" }, B: { ajudantes: "gosta" }, C: { ajudantes: "gosta" }, D: { ajudantes: "pode" }, E: { ajudantes: "pode" },
    });
    const base = { data: DOMINGO, funcaoId: F.ajudantes, origem: "auto" as const, travada: false };
    const v1 = { ...base, id: 1, vaga: 1, pessoaId: ctx.id("A"), backupPessoaId: ctx.id("E") };
    const v2 = { ...base, id: 2, vaga: 2, pessoaId: ctx.id("B"), backupPessoaId: ctx.id("C") };
    const o = opcoesDeBackup({ escalacao: v1, doDia: [v1, v2], contexto: ctx, historico: [] });
    expect(o.map((x) => [x.pessoaId, x.jaEBackup])).toEqual([[ctx.id("D"), false], [ctx.id("C"), true]]);
  });

  it("pela Oferta, usa o backup da Ceia", async () => {
    const { opcoesDeBackup } = await import("@/domain/escala/substituir");
    const ctx = contexto({ A: { ceia: "gosta" }, B: { ceia: "gosta" }, C: { ceia: "pode" } });
    const base = {
      data: DOMINGO, vaga: 1, pessoaId: ctx.id("A"), backupPessoaId: ctx.id("B"), origem: "auto" as const, travada: false,
    };
    const ceia = { ...base, id: 1, funcaoId: F.ceia };
    const oferta = { ...base, id: 2, funcaoId: F.oferta };
    const o = opcoesDeBackup({ escalacao: oferta, doDia: [ceia, oferta], contexto: ctx, historico: [] });
    expect(o).toEqual([expect.objectContaining({ pessoaId: ctx.id("C"), jaEBackup: false })]);
  });
});

describe("outrasPessoas", () => {
  it("oferece quem está fora da regra, com o motivo, e nunca quem está indisponível", async () => {
    const { outrasPessoas } = await import("@/domain/escala/substituir");
    const ctx = contexto({
      A: { leitura: "gosta" }, B: { leitura: "gosta" }, C: {}, D: { canticos: "gosta" }, E: {},
    });
    ctx.indisponibilidades.push({ pessoaId: ctx.id("E"), inicio: DOMINGO, fim: DOMINGO });
    const base = { data: DOMINGO, vaga: 1, origem: "auto" as const, travada: false };
    const leitura = { ...base, id: 1, funcaoId: F.leitura, pessoaId: ctx.id("A"), backupPessoaId: ctx.id("B") };
    const canticos = { ...base, id: 2, funcaoId: F.canticos, pessoaId: ctx.id("D"), backupPessoaId: null };
    const o = outrasPessoas(
      { escalacao: leitura, doDia: [leitura, canticos], contexto: ctx, historico: [] },
      { sugeridas: [ctx.id("B")], excluir: [ctx.id("A")] },
    );
    // C está livre (Nunca na Leitura); D já está nos Cânticos; E não pode no dia; A e B ficam de fora.
    expect(o.map((x) => [x.pessoaId, x.nivel, x.jaFazNoDia])).toEqual([
      [ctx.id("C"), null, []],
      [ctx.id("D"), null, [F.canticos]],
    ]);
  });

  it("quem faz a função vem antes de quem está como Nunca", async () => {
    const { outrasPessoas } = await import("@/domain/escala/substituir");
    const ctx = contexto({ A: { leitura: "gosta" }, B: {}, C: { leitura: "pode", canticos: "gosta" } });
    const base = { data: DOMINGO, vaga: 1, origem: "auto" as const, travada: false };
    const leitura = { ...base, id: 1, funcaoId: F.leitura, pessoaId: ctx.id("A"), backupPessoaId: null };
    const canticos = { ...base, id: 2, funcaoId: F.canticos, pessoaId: ctx.id("C"), backupPessoaId: null };
    const o = outrasPessoas(
      { escalacao: leitura, doDia: [leitura, canticos], contexto: ctx, historico: [] },
      { sugeridas: [], excluir: [ctx.id("A")] },
    );
    expect(o.map((x) => [x.pessoaId, x.nivel])).toEqual([[ctx.id("C"), "pode"], [ctx.id("B"), null]]);
  });
});
