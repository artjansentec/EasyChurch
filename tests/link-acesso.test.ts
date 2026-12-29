import { describe, expect, it } from "vitest";
import { gerarToken, hashDoToken, linkDoWhatsapp, mensagemDoLink, tokenComFormatoValido } from "@/lib/link-acesso";

describe("link de acesso", () => {
  it("gera tokens diferentes, com o formato aceito", () => {
    const a = gerarToken();
    const b = gerarToken();
    expect(a).not.toBe(b);
    expect(tokenComFormatoValido(a)).toBe(true);
  });

  it("recusa o que não tem forma de token", () => {
    expect(tokenComFormatoValido("")).toBe(false);
    expect(tokenComFormatoValido("abc")).toBe(false);
    expect(tokenComFormatoValido(`${gerarToken()}x`)).toBe(false);
    expect(tokenComFormatoValido("../".padEnd(43, "a"))).toBe(false);
  });

  it("o banco guarda o hash, nunca o token", () => {
    const t = gerarToken();
    expect(hashDoToken(t)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashDoToken(t)).not.toContain(t);
    expect(hashDoToken(t)).toBe(hashDoToken(t));
  });

  it("mensagem com o primeiro nome, o link e a validade", () => {
    const m = mensagemDoLink("Maria da Silva", "https://exemplo/login/link/x");
    expect(m).toContain("Olá, Maria!");
    expect(m).toContain("https://exemplo/login/link/x");
    expect(m).toContain("24 horas");
  });

  it("WhatsApp com e sem número", () => {
    expect(linkDoWhatsapp("oi", "+55 (31) 99999-9999")).toBe("https://wa.me/5531999999999?text=oi");
    expect(linkDoWhatsapp("a b", null)).toBe("https://wa.me/?text=a%20b");
  });
});
