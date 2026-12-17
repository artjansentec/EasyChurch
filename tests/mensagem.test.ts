import { describe, expect, it } from "vitest";
import { interpretarComando } from "@/domain/bot/comandos";
import { domingosEntre, proximoDomingo } from "@/domain/datas";
import { avaliarEdicao } from "@/domain/escala/editar";
import { juntarNomes, textoAvisoSubstituto, textoEscala } from "@/domain/mensagem/escala";
import type { Escalacao } from "@/domain/tipos";
import { contexto, F, FUNCOES } from "./fixtures";

const DOMINGO = "2026-12-13";

describe("textoEscala", () => {
  it("segue o modelo da seção 6 do REGRAS.md", () => {
    const ctx = contexto({
      Luis: {}, Bruno: {}, Washington: {}, Clayton: {}, "Tiago G": {}, João: {}, Edu: {}, Jairo: {},
    });
    const e = (funcaoId: number, nome: string, vaga = 1): Escalacao => ({
      data: DOMINGO, funcaoId, vaga, pessoaId: ctx.id(nome), backupPessoaId: null, origem: "auto", travada: false,
    });
    const texto = textoEscala({
      data: DOMINGO,
      funcoes: FUNCOES,
      pessoas: ctx.pessoas,
      escalacoes: [
        e(F.ed, "Luis"), e(F.abertura, "Bruno"), e(F.canticos, "Washington"), e(F.ceia, "Clayton"),
        e(F.ajudantes, "Tiago G", 1), e(F.ajudantes, "João", 2), e(F.oferta, "Edu"),
        e(F.leitura, "João"), e(F.mensagem, "Jairo"),
      ],
    });
    expect(texto).toBe(
      [
        "📖 *Escala de Domingo — 13/12/2026*",
        "",
        "Boa tarde, irmãos!",
        "Segue a escala deste domingo. Estejamos prontos para prestar um louvor digno ao nosso glorioso Deus. 🙏",
        "",
        "📚 *Escola Dominical:* Luis",
        "🎤 *Abertura:* Bruno",
        "🎶 *Cânticos:* Washington",
        "🍞 *Ceia:* Clayton",
        "🤝 *Ajudantes:* Tiago G e João",
        "💰 *Oferta:* Edu",
        "📜 *Leitura:* João",
        "✝️ *Mensagem:* Jairo",
        "",
        "Algum imprevisto? Avise o quanto antes.",
        "Grato a todos!",
      ].join("\n"),
    );
  });

  it("marca vagas vazias como 'a definir'", () => {
    const texto = textoEscala({ data: DOMINGO, funcoes: FUNCOES, pessoas: [], escalacoes: [] });
    expect(texto).toContain("✝️ *Mensagem:* _a definir_");
  });

  it("junta nomes no português", () => {
    expect(juntarNomes(["A"])).toBe("A");
    expect(juntarNomes(["A", "B"])).toBe("A e B");
    expect(juntarNomes(["A", "B", "C"])).toBe("A, B e C");
  });
});

describe("textoAvisoSubstituto", () => {
  it("avisa que era o backup previsto e não fala de motivo", () => {
    const t = textoAvisoSubstituto({ nome: "Ana", funcao: "Leitura", data: DOMINGO, eraBackupPrevisto: true });
    expect(t).toContain("Você era o backup previsto para *Leitura* no domingo 13/12/2026");
    expect(t.toLowerCase()).not.toMatch(/motivo|porque|faltou/);
  });
});

describe("avaliarEdicao", () => {
  it("aceita a troca mas avisa quando fere regras", () => {
    const ctx = contexto({ Jairo: { mensagem: "gosta" }, Ana: { ceia: "gosta" } });
    ctx.indisponibilidades.push({ pessoaId: ctx.id("Ana"), inicio: DOMINGO, fim: DOMINGO });
    const mensagem: Escalacao = {
      data: DOMINGO, funcaoId: F.mensagem, vaga: 1, pessoaId: ctx.id("Jairo"),
      backupPessoaId: null, origem: "auto", travada: false,
    };
    const ceia: Escalacao = { ...mensagem, funcaoId: F.ceia, pessoaId: null };
    const alertas = avaliarEdicao({ escalacao: ceia, novaPessoaId: ctx.id("Jairo"), doDia: [mensagem, ceia], contexto: ctx });
    expect(alertas.map((a) => a.tipo).sort()).toEqual(["conflito_no_dia", "preferencia_nunca"]);
    const alertasAna = avaliarEdicao({ escalacao: ceia, novaPessoaId: ctx.id("Ana"), doDia: [mensagem, ceia], contexto: ctx });
    expect(alertasAna.map((a) => a.tipo)).toEqual(["indisponivel"]);
  });
});

describe("datas", () => {
  it("lista domingos e acha o próximo", () => {
    expect(domingosEntre("2027-01-01", "2027-01-31")).toEqual([
      "2027-01-03", "2027-01-10", "2027-01-17", "2027-01-24", "2027-01-31",
    ]);
    expect(proximoDomingo("2026-12-17")).toBe("2026-12-20");
    expect(proximoDomingo("2026-12-20")).toBe("2026-12-20");
  });
});

describe("interpretarComando", () => {
  it("entende os comandos com ou sem acento", () => {
    expect(interpretarComando("Escala")).toEqual({ tipo: "escala" });
    expect(interpretarComando("mês")).toEqual({ tipo: "mes" });
    expect(interpretarComando("  falta   João Silva ")).toEqual({ tipo: "falta", nome: "João Silva" });
    expect(interpretarComando("falta")).toEqual({ tipo: "ajuda" });
    expect(interpretarComando("oi")).toEqual({ tipo: "ajuda" });
  });
});
