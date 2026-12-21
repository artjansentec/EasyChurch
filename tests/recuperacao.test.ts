import { describe, expect, it } from "vitest";
import { codigoDeRecuperacao, codigoFraco, mesmoCodigo, recuperacaoPermitida } from "@/lib/recuperacao";

describe("esqueci a senha", () => {
  it("só administrador com o código certo", () => {
    expect(recuperacaoPermitida({ permissao: "admin" }, "codigo-certo-123", "codigo-certo-123")).toBe(true);
    expect(recuperacaoPermitida({ permissao: "escala" }, "codigo-certo-123", "codigo-certo-123")).toBe(false);
    expect(recuperacaoPermitida({ permissao: "consulta" }, "codigo-certo-123", "codigo-certo-123")).toBe(false);
    expect(recuperacaoPermitida({ permissao: "admin" }, "codigo-errado", "codigo-certo-123")).toBe(false);
    expect(recuperacaoPermitida(undefined, "codigo-certo-123", "codigo-certo-123")).toBe(false);
  });

  it("compara o código inteiro", () => {
    expect(mesmoCodigo("abc", "abc")).toBe(true);
    expect(mesmoCodigo("abc", "abcd")).toBe(false);
    expect(mesmoCodigo("", "abc")).toBe(false);
  });

  it("usa o código próprio; sem ele, o ADMIN_SENHA", () => {
    expect(codigoDeRecuperacao({ CODIGO_RECUPERACAO: "proprio-codigo", ADMIN_SENHA: "inicial-123" })).toBe("proprio-codigo");
    expect(codigoDeRecuperacao({ ADMIN_SENHA: "inicial-123" })).toBe("inicial-123");
    expect(codigoDeRecuperacao({})).toBeUndefined();
  });

  it("avisa quando o código é fraco", () => {
    expect(codigoFraco({})).toBe(true);
    expect(codigoFraco({ CODIGO_RECUPERACAO: "curto-demais" })).toBe(true);
    expect(codigoFraco({ CODIGO_RECUPERACAO: "x".repeat(20) })).toBe(false);
  });
});
