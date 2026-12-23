import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { dataDoDia, encontrarPessoa, interpretarComando, PERMISSAO_DO_COMANDO, textoAjuda } from "@/domain/bot/comandos";
import { assinaturaValida, extrairMensagens, variantesDoNumero } from "@/domain/bot/webhook";

describe("comandos do bot", () => {
  it("falta com o domingo no fim", () => {
    expect(interpretarComando("falta Pedro 10/01")).toEqual({ tipo: "falta", nome: "Pedro", dia: "10/01" });
    expect(interpretarComando("Falta João Silva dia 3/1")).toEqual({ tipo: "falta", nome: "João Silva", dia: "03/01" });
    expect(interpretarComando("falta Tiago")).toEqual({ tipo: "falta", nome: "Tiago" });
    expect(interpretarComando("falta 10/01")).toEqual({ tipo: "ajuda" });
    expect(interpretarComando("eventos")).toEqual({ tipo: "avisos" });
  });

  it("dia/mês vira a próxima data (ou a do ano que vem)", () => {
    expect(dataDoDia("10/01", "2026-12-23")).toBe("2027-01-10");
    expect(dataDoDia("27/12", "2026-12-23")).toBe("2026-12-27");
    expect(dataDoDia("23/12", "2026-12-23")).toBe("2026-12-23");
    expect(dataDoDia("31/04", "2026-12-23")).toBeNull();
    expect(dataDoDia("10/13", "2026-12-23")).toBeNull();
  });

  it("acha a pessoa pelo nome, apelido ou começo das palavras", () => {
    const pessoas = [
      { nome: "João Silva", apelido: "João" },
      { nome: "João Pedro Souza", apelido: "JP" },
      { nome: "Tomé Andrade", apelido: "Tomé" },
    ];
    expect(encontrarPessoa("joao", pessoas)).toEqual({ tipo: "uma", pessoa: pessoas[0] });
    expect(encontrarPessoa("jp", pessoas)).toEqual({ tipo: "uma", pessoa: pessoas[1] });
    expect(encontrarPessoa("tome", pessoas)).toEqual({ tipo: "uma", pessoa: pessoas[2] });
    expect(encontrarPessoa("jo so", pessoas)).toEqual({ tipo: "uma", pessoa: pessoas[1] });
    expect(encontrarPessoa("jo", pessoas).tipo).toBe("varias");
    expect(encontrarPessoa("Maria", pessoas).tipo).toBe("nenhuma");
  });

  it("quem só consulta não vê falta nem gerar na ajuda", () => {
    const consulta = textoAjuda((t) => PERMISSAO_DO_COMANDO[t] === "consulta");
    expect(consulta).toContain("*escala*");
    expect(consulta).not.toContain("*falta");
    expect(consulta).not.toContain("*gerar*");
    expect(textoAjuda(() => true)).toContain("*gerar*");
  });
});

describe("webhook do WhatsApp", () => {
  const segredo = "segredo-de-teste";
  const corpo = JSON.stringify({ object: "whatsapp_business_account" });
  const assinar = (c: string, s = segredo) => `sha256=${createHmac("sha256", s).update(c).digest("hex")}`;

  it("só aceita a assinatura feita com o App Secret", () => {
    expect(assinaturaValida(corpo, assinar(corpo), segredo)).toBe(true);
    expect(assinaturaValida(corpo + " ", assinar(corpo), segredo)).toBe(false);
    expect(assinaturaValida(corpo, assinar(corpo, "outro"), segredo)).toBe(false);
    expect(assinaturaValida(corpo, null, segredo)).toBe(false);
    expect(assinaturaValida(corpo, "sha256=abc", segredo)).toBe(false);
    expect(assinaturaValida(corpo, assinar(corpo, ""), "")).toBe(false);
  });

  it("pega só as mensagens de texto", () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [{
        changes: [{
          field: "messages",
          value: {
            messages: [
              { id: "wamid.1", from: "5511900000000", type: "text", text: { body: "escala" } },
              { id: "wamid.2", from: "5511900000000", type: "image", image: {} },
              { id: "wamid.3", from: "nao-e-numero", type: "text", text: { body: "oi" } },
            ],
            statuses: [{ id: "wamid.0", status: "read" }],
          },
        }],
      }],
    };
    expect(extrairMensagens(payload)).toEqual([{ id: "wamid.1", de: "5511900000000", texto: "escala" }]);
    expect(extrairMensagens({ object: "page" })).toEqual([]);
    expect(extrairMensagens(null)).toEqual([]);
  });

  it("celular do Brasil com e sem o nono dígito", () => {
    expect(variantesDoNumero("5511900000000")).toEqual(["5511900000000", "551100000000"]);
    expect(variantesDoNumero("551180000000")).toEqual(["551180000000", "5511980000000"]);
    // Fixo (começa com 2 a 5) não ganha o 9; outros países ficam como estão.
    expect(variantesDoNumero("551130000000")).toEqual(["551130000000"]);
    expect(variantesDoNumero("14155550000")).toEqual(["14155550000"]);
  });
});
