import { describe, expect, it } from "vitest";
import { MAX_DESCRICAO, descricaoRecusada, pedePessoas, erroDoServico, esperaDoServico, pedidoDoFundo, SUGESTOES_FUNDO, urlFundoIA } from "@/lib/fundo-ia";

describe("fundo do banner por IA", () => {
  it("troca a sugestão pela descrição em inglês e não fala em pessoas", () => {
    const p = pedidoDoFundo("Natal");
    expect(p).toContain(`Scene: ${SUGESTOES_FUNDO.Natal}.`);
    expect(p).toMatch(/^Background artwork for a Christian church/);
    expect(p).not.toMatch(/people|person|woman|man\b/i);
  });

  it("descrição livre vai como foi digitada", () => {
    expect(pedidoDoFundo("  montanhas  ")).toContain("Scene: montanhas.");
  });

  it("o brief muda com a finalidade e sempre limita o escopo", () => {
    const escala = pedidoDoFundo("montanhas", "escala");
    const evento = pedidoDoFundo("montanhas", "evento");
    expect(escala).toContain("Sunday worship");
    expect(evento).toContain("community gathering");
    for (const p of [escala, evento]) {
      expect(p).toContain("Only landscapes, nature, sky, light");
      expect(p).toContain("suitable for the whole family");
    }
  });

  it("descrição no tamanho máximo ainda cabe no que a IA lê (~1.200 letras)", () => {
    expect(pedidoDoFundo("a".repeat(MAX_DESCRICAO)).length).toBeLessThanOrEqual(1200);
    expect(pedidoDoFundo("a".repeat(MAX_DESCRICAO + 300)).length).toBe(pedidoDoFundo("a".repeat(MAX_DESCRICAO)).length);
  });

  it("monta o endereço com tamanho do banner e semente", () => {
    const u = new URL(urlFundoIA("Natal", 42));
    expect(u.hostname).toBe("image.pollinations.ai");
    expect(u.searchParams.get("width")).toBe("1080");
    expect(u.searchParams.get("height")).toBe("1350");
    expect(u.searchParams.get("seed")).toBe("42");
    expect(u.searchParams.get("safe")).toBe("true");
  });

  it("explica os erros do serviço grátis", () => {
    expect(erroDoServico(402, "FREE_LIMIT")).toMatch(/45 segundos/);
    expect(erroDoServico(503)).toMatch(/Muita gente/);
    expect(erroDoServico(500)).toMatch(/não respondeu/);
  });

  it("diz quanto esperar antes de tentar de novo", () => {
    expect(esperaDoServico(402, "FREE_LIMIT", "Free limit reached. Retry after 14s, or get")).toBe(14);
    expect(esperaDoServico(402, "FREE_LIMIT")).toBe(45);
    expect(esperaDoServico(503, undefined, undefined, "10")).toBe(10);
    expect(esperaDoServico(503)).toBe(10);
    expect(esperaDoServico(500)).toBe(20);
  });

  it("recusa corpo, romance e imagens de santos; aceita paisagens, símbolos e bonequinhos", () => {
    for (const d of ["moça de biquíni", "corpo", "pelada", "casal se beijando", "anjo", "Jesus na cruz", "imagem de Maria", "crucifixo", "naked"]) {
      expect(descricaoRecusada(d), d).not.toBeNull();
    }
    for (const d of [
      "Natal", "montanhas ao pôr do sol", "flores amarelas", "manhã de domingo", "cruz de madeira",
      "bonequinhos felizes", "família de bonequinhos na igreja", "pomba do Espírito Santo", "Santa Ceia",
      "festa de Natal em maio", "linda paisagem", "crianças cantando",
    ]) {
      expect(descricaoRecusada(d), d).toBeNull();
    }
  });

  it("com pessoas, o pedido vira ilustração de bonequinhos, nunca foto", () => {
    expect(pedePessoas("bonequinhos felizes")).toBe(true);
    expect(pedePessoas("crianças cantando")).toBe(true);
    expect(pedePessoas("montanhas")).toBe(false);
    const p = pedidoDoFundo("família de bonequinhos na igreja", "evento");
    expect(p).toContain("cartoon figures");
    expect(p).toContain("fully dressed in modest");
    expect(p).toContain("Flat vector illustration");
    expect(p).not.toContain("photography");
    expect(pedidoDoFundo("Bonequinhos felizes")).toContain("Flat vector illustration");
    expect(pedidoDoFundo("montanhas")).toContain("photography");
    for (const d of ["a".repeat(MAX_DESCRICAO), "bonequinho " + "a".repeat(MAX_DESCRICAO)]) {
      expect(pedidoDoFundo(d).length).toBeLessThanOrEqual(1300);
    }
  });

  it("símbolos protestantes no escopo", () => {
    const p = pedidoDoFundo("montanhas");
    expect(p).toContain("Protestant Christian symbols");
    expect(p).toContain("empty wooden cross");
    expect(p).toContain("dove");
  });
});
