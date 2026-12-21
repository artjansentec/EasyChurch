import { describe, expect, it } from "vitest";
import { erroDoServico, pedidoDoFundo, SUGESTOES_FUNDO, urlFundoIA } from "@/lib/fundo-ia";

describe("fundo do banner por IA", () => {
  it("troca a sugestão pela descrição em inglês e não fala em pessoas", () => {
    const p = pedidoDoFundo("Natal");
    expect(p.startsWith(SUGESTOES_FUNDO.Natal)).toBe(true);
    expect(p).not.toMatch(/people|person|woman|man\b/i);
  });

  it("descrição livre vai como foi digitada", () => {
    expect(pedidoDoFundo("  montanhas  ").startsWith("montanhas,")).toBe(true);
  });

  it("monta o endereço com tamanho do banner e semente", () => {
    const u = new URL(urlFundoIA("Natal", 42));
    expect(u.hostname).toBe("image.pollinations.ai");
    expect(u.searchParams.get("width")).toBe("1080");
    expect(u.searchParams.get("height")).toBe("1350");
    expect(u.searchParams.get("seed")).toBe("42");
  });

  it("explica os erros do serviço grátis", () => {
    expect(erroDoServico(402, "FREE_LIMIT")).toMatch(/45 segundos/);
    expect(erroDoServico(503)).toMatch(/cheio/);
    expect(erroDoServico(500)).toMatch(/Enviar imagem|envie uma imagem/i);
  });
});
