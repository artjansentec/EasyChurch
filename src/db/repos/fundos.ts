import { and, desc, eq, gte, inArray, isNotNull, notInArray } from "drizzle-orm";
import { db, schema as s } from "../client";

export type TipoBanner = "escala" | "evento";
const CHAVE: Record<TipoBanner, string> = { escala: "fundo_banner_escala", evento: "fundo_banner_evento" };

/** Fundos guardados, mais novos primeiro (sem a imagem, que é pesada). */
export async function listarFundos() {
  return db()
    .select({ id: s.fundosBanner.id, descricao: s.fundosBanner.descricao, origem: s.fundosBanner.origem })
    .from(s.fundosBanner)
    .orderBy(desc(s.fundosBanner.id));
}

export async function imagemDoFundo(id: number): Promise<string | undefined> {
  const [f] = await db().select({ imagem: s.fundosBanner.imagem }).from(s.fundosBanner).where(eq(s.fundosBanner.id, id));
  return f?.imagem;
}

export async function salvarFundo(dados: { descricao: string; origem: "ia" | "envio"; imagem: string }) {
  const [f] = await db().insert(s.fundosBanner).values(dados).returning({ id: s.fundosBanner.id });
  return f.id;
}

export async function apagarFundo(id: number) {
  await db().delete(s.fundosBanner).where(eq(s.fundosBanner.id, id));
  // Banner que usava este fundo volta a ficar sem fundo.
  await db()
    .delete(s.config)
    .where(and(inArray(s.config.chave, Object.values(CHAVE)), eq(s.config.valor, String(id))));
}

/** Qual fundo cada tipo de banner usa (id ou null = sem fundo). */
export async function fundosEmUso(): Promise<Record<TipoBanner, number | null>> {
  const linhas = await db().select().from(s.config).where(inArray(s.config.chave, Object.values(CHAVE)));
  const id = (t: TipoBanner) => {
    const v = Number(linhas.find((l) => l.chave === CHAVE[t])?.valor);
    return Number.isInteger(v) && v > 0 ? v : null;
  };
  return { escala: id("escala"), evento: id("evento") };
}

export async function definirFundo(tipo: TipoBanner, id: number | null) {
  if (id === null) {
    await db().delete(s.config).where(eq(s.config.chave, CHAVE[tipo]));
    return;
  }
  await db()
    .insert(s.config)
    .values({ chave: CHAVE[tipo], valor: String(id) })
    .onConflictDoUpdate({ target: s.config.chave, set: { valor: String(id) } });
}

/** Imagem (base64) do fundo em uso no tipo de banner, se houver. */
export async function imagemEmUso(tipo: TipoBanner): Promise<string | null> {
  const id = (await fundosEmUso())[tipo];
  return id ? ((await imagemDoFundo(id)) ?? null) : null;
}

/** Fundos escolhidos para eventos que ainda não passaram (uma semana de folga). */
export async function fundosDeEventos(): Promise<number[]> {
  const linhas = await db()
    .selectDistinct({ id: s.eventos.fundoId })
    .from(s.eventos)
    .where(and(isNotNull(s.eventos.fundoId), gte(s.eventos.inicio, new Date(Date.now() - 7 * 86_400_000))));
  return linhas.map((l) => l.id).filter((x): x is number => x !== null);
}

/** Fundo próprio do evento (null = volta a usar o padrão dos eventos). */
export async function definirFundoDoEvento(eventoId: number, id: number | null) {
  await db().update(s.eventos).set({ fundoId: id }).where(eq(s.eventos.id, eventoId));
}

/** Imagem do banner de um evento: o fundo dele, senão o padrão dos eventos. */
export async function imagemDoEvento(fundoId: number | null): Promise<string | null> {
  if (fundoId) {
    const propria = await imagemDoFundo(fundoId);
    if (propria) return propria;
  }
  return imagemEmUso("evento");
}

/** Guarda só os `maximo` mais novos, sem apagar os que estão em uso. */
export async function limparFundosAntigos(maximo: number, emUso: number[]) {
  const ficam = (await listarFundos()).slice(0, maximo).map((f) => f.id);
  const proteger = [...new Set([...ficam, ...emUso])];
  await db().delete(s.fundosBanner).where(notInArray(s.fundosBanner.id, proteger));
}
