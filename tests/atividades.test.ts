import { describe, expect, it } from "vitest";
import { curto, ehTipoAtividade } from "@/lib/atividades";
import { descreverChave } from "@/lib/avisos";

describe("registro de atividades", () => {
  it("descreve as chaves dos avisos em português", () => {
    expect(descreverChave("escala:2027-01-10")).toBe("da escala de 10/01");
    expect(descreverChave("ev:12:7")).toBe("do evento 12 (7 dias antes)");
    expect(descreverChave("ev:12:0")).toBe("do evento 12 (no dia)");
    expect(descreverChave("aniv:2027-01")).toBe("dos aniversariantes de 01/2027");
  });

  it("limpa texto digitado e valida o assunto", () => {
    expect(curto("  ana\n\tsilva  ")).toBe("ana  silva");
    expect(curto("x".repeat(100), 10)).toHaveLength(10);
    expect(ehTipoAtividade("escala")).toBe(true);
    expect(ehTipoAtividade("senha")).toBe(false);
  });
});
