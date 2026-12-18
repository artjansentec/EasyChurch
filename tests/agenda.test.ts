import { describe, expect, it } from "vitest";
import { eventoDaEscala, gerarIcs, horarioUTC, linkGoogleAgenda } from "@/domain/agenda/ics";
import { textoAvisoSubstituto, textoDatasDaPessoa } from "@/domain/mensagem/escala";

const leitura = eventoDaEscala({ data: "2027-01-03", funcaoId: 7, vaga: 1, slug: "leitura", funcao: "Leitura", emoji: "📜" });
const mensagem = eventoDaEscala({ data: "2027-01-10", funcaoId: 8, vaga: 1, slug: "mensagem", funcao: "Mensagem", emoji: "✝️" });

describe("agenda sem conta Google", () => {
  it("culto às 10h de Brasília vira 13h UTC, com 2h de duração", () => {
    expect(horarioUTC("2027-01-03")).toEqual({ inicio: "20270103T130000Z", fim: "20270103T150000Z" });
  });

  it("gera um .ics válido com lembretes; Mensagem tem aviso 60 e 30 dias antes", () => {
    const ics = gerarIcs("Escala · Ana", [leitura, mensagem], new Date("2026-12-18T12:00:00Z"));
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain("UID:escala-2027-01-03-7-1@easychurch");
    expect(ics).toContain("DTSTART:20270103T130000Z");
    expect(ics).toContain(`TRIGGER:-PT${60 * 24 * 60}M`);
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2 + 4);
    // Linhas longas são dobradas (máx. 75 bytes) e voltam inteiras ao desdobrar.
    expect(ics.replaceAll("\r\n ", "")).toContain("às 10h. Algum imprevisto?");
    for (const l of ics.split("\r\n")) expect(Buffer.byteLength(l)).toBeLessThanOrEqual(75);
  });

  it("link do Google Agenda já vem com data, hora e fuso", () => {
    const url = new URL(linkGoogleAgenda(leitura));
    expect(url.hostname).toBe("calendar.google.com");
    expect(url.searchParams.get("action")).toBe("TEMPLATE");
    expect(url.searchParams.get("dates")).toBe("20270103T130000Z/20270103T150000Z");
    expect(url.searchParams.get("text")).toContain("Leitura");
  });
});

describe("mensagens com a agenda", () => {
  it("aviso ao substituto leva o link da agenda e nunca o motivo", () => {
    const t = textoAvisoSubstituto({
      nome: "Ana",
      funcao: "Leitura",
      data: "2027-01-03",
      eraBackupPrevisto: true,
      linkAgenda: "https://exemplo/agenda",
    });
    expect(t).toContain("https://exemplo/agenda");
    expect(t).not.toMatch(/motivo|doente|viagem/i);
  });

  it("datas da pessoa no mês, com o arquivo da agenda", () => {
    const t = textoDatasDaPessoa({
      nome: "Ana",
      mes: "2027-01",
      itens: [
        { data: "2027-01-10", funcao: "Mensagem", emoji: "✝️" },
        { data: "2027-01-03", funcao: "Leitura", emoji: "📜" },
      ],
      linkArquivo: "https://exemplo/agenda.ics",
    });
    expect(t).toContain("Janeiro");
    expect(t.indexOf("03/01")).toBeLessThan(t.indexOf("10/01"));
    expect(t).toContain("https://exemplo/agenda.ics");
  });
});
