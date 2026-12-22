import { describe, expect, it } from "vitest";
import { celula, paraCsv } from "@/lib/csv";
import { crc32, criarZip } from "@/lib/zip";

describe("exportar dados", () => {
  it("CSV com ; , aspas, datas de Brasília e proteção contra fórmula", () => {
    expect(celula('Ana "Tiaguinho"; filha')).toBe('"Ana ""Tiaguinho""; filha"');
    expect(celula(new Date("2027-01-10T13:00:00Z"))).toBe("2027-01-10 10:00");
    expect(celula(true)).toBe("sim");
    expect(celula(null)).toBe("");
    expect(celula("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(celula("-3")).toBe("-3");
    expect(paraCsv([{ a: 1, b: "x" }])).toBe("\uFEFFa;b\r\n1;x\r\n");
    expect(paraCsv([], ["id", "nome"])).toBe("\uFEFFid;nome\r\n");
  });

  it("zip: CRC32 padrão e estrutura", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
    const z = criarZip([{ nome: "a.csv", conteudo: "oi" }, { nome: "ação.txt", conteudo: "é" }]);
    const v = new DataView(z.buffer);
    expect(v.getUint32(0, true)).toBe(0x04034b50);
    expect(v.getUint32(z.length - 22, true)).toBe(0x06054b50);
    expect(v.getUint16(z.length - 22 + 10, true)).toBe(2);
  });
});
