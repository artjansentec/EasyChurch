import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { domingosEntre } from "@/domain/datas";
import type { DataISO, Escalacao } from "@/domain/tipos";
import { db, schema as s } from "../client";

const colunas = {
  id: s.escalacoes.id,
  data: s.escalacoes.data,
  funcaoId: s.escalacoes.funcaoId,
  vaga: s.escalacoes.vaga,
  pessoaId: s.escalacoes.pessoaId,
  backupPessoaId: s.escalacoes.backupPessoaId,
  origem: s.escalacoes.origem,
  travada: s.escalacoes.travada,
};

export async function listarEscalacoes(inicio: DataISO, fim: DataISO): Promise<Escalacao[]> {
  return db()
    .select(colunas)
    .from(s.escalacoes)
    .where(and(gte(s.escalacoes.data, inicio), lte(s.escalacoes.data, fim)))
    .orderBy(asc(s.escalacoes.data), asc(s.escalacoes.funcaoId), asc(s.escalacoes.vaga));
}

export async function buscarEscalacao(id: number): Promise<Escalacao | undefined> {
  const [e] = await db().select(colunas).from(s.escalacoes).where(eq(s.escalacoes.id, id));
  return e;
}

/** Domingos com culto entre as datas (o padrão é ter culto). */
export async function domingosComCulto(inicio: DataISO, fim: DataISO): Promise<DataISO[]> {
  const semCulto = await db()
    .select({ data: s.domingos.data })
    .from(s.domingos)
    .where(and(gte(s.domingos.data, inicio), lte(s.domingos.data, fim), eq(s.domingos.temCulto, false)));
  const fora = new Set(semCulto.map((d) => d.data));
  return domingosEntre(inicio, fim).filter((d) => !fora.has(d));
}

/**
 * Grava o resultado de uma geração numa transação:
 * apaga as vagas não travadas das datas e insere as novas; nas travadas só atualiza o backup.
 * Com `apagarTravadas`, apaga também as travadas (refazer o domingo do zero).
 */
export async function salvarGeracao(
  datas: DataISO[],
  escalacoes: Escalacao[],
  apagarTravadas = false,
): Promise<void> {
  if (datas.length === 0) return;
  const d = db();
  const ops: BatchItem<"pg">[] = [
    d
      .delete(s.escalacoes)
      .where(
        apagarTravadas
          ? inArray(s.escalacoes.data, datas)
          : and(inArray(s.escalacoes.data, datas), eq(s.escalacoes.travada, false)),
      ),
  ];
  for (const e of escalacoes.filter((x) => x.travada && x.id !== undefined)) {
    ops.push(
      d
        .update(s.escalacoes)
        .set({ backupPessoaId: e.backupPessoaId, atualizadoEm: sql`now()` })
        .where(eq(s.escalacoes.id, e.id!)),
    );
  }
  const novas = escalacoes.filter((x) => !x.travada);
  if (novas.length) {
    ops.push(
      d.insert(s.escalacoes).values(
        novas.map((e) => ({
          data: e.data,
          funcaoId: e.funcaoId,
          vaga: e.vaga,
          pessoaId: e.pessoaId,
          backupPessoaId: e.backupPessoaId,
          origem: e.origem,
          travada: false,
        })),
      ),
    );
  }
  await d.batch(ops as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
}

/** Grava uma substituição inteira numa transação. */
export async function salvarSubstituicao(args: {
  atualizada: Escalacao;
  juntas: Escalacao[];
  outras: Escalacao[];
  saiu: number;
  entrou: number | null;
  coordenadorId: number;
}) {
  const { atualizada, juntas, outras, saiu, entrou, coordenadorId } = args;
  const d = db();
  const ops: BatchItem<"pg">[] = [
    ...[atualizada, ...juntas].map((e) =>
      d
        .update(s.escalacoes)
        .set({
          pessoaId: e.pessoaId,
          backupPessoaId: e.backupPessoaId,
          origem: "substituicao",
          travada: true,
          atualizadoEm: sql`now()`,
        })
        .where(eq(s.escalacoes.id, e.id!)),
    ),
    // A falta vira indisponibilidade no dia, para nenhuma regra escalar a pessoa de novo.
    d.insert(s.indisponibilidades).values({
      pessoaId: saiu,
      inicio: atualizada.data,
      fim: atualizada.data,
      motivoInterno: "falta registrada",
    }),
    d.insert(s.substituicoes).values({
      escalacaoId: atualizada.id!,
      saiuPessoaId: saiu,
      entrouPessoaId: entrou,
      criadoPor: coordenadorId,
    }),
  ];
  for (const o of outras) {
    ops.push(
      d
        .update(s.escalacoes)
        .set({ backupPessoaId: o.backupPessoaId, atualizadoEm: sql`now()` })
        .where(eq(s.escalacoes.id, o.id!)),
    );
  }
  await d.batch(ops as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
}

/** Volta uma substituição atrás: as vagas como eram, sem a falta e sem o registro da troca. */
export async function desfazerSubstituicao(args: { antes: Escalacao[]; escalacaoId: number; saiu: number; data: DataISO }) {
  const { antes, escalacaoId, saiu, data } = args;
  const d = db();
  const i = s.indisponibilidades;
  // Só a falta que a troca criou. O que a pessoa marcou no cadastro continua.
  const [falta] = await d
    .select({ id: i.id })
    .from(i)
    .where(and(eq(i.pessoaId, saiu), eq(i.inicio, data), eq(i.fim, data), eq(i.motivoInterno, "falta registrada")))
    .orderBy(desc(i.id))
    .limit(1);
  const [troca] = await d
    .select({ id: s.substituicoes.id })
    .from(s.substituicoes)
    .where(eq(s.substituicoes.escalacaoId, escalacaoId))
    .orderBy(desc(s.substituicoes.id))
    .limit(1);
  const ops: BatchItem<"pg">[] = antes.map((e) =>
    d
      .update(s.escalacoes)
      .set({
        pessoaId: e.pessoaId,
        backupPessoaId: e.backupPessoaId,
        origem: e.origem,
        travada: e.travada,
        atualizadoEm: sql`now()`,
      })
      .where(eq(s.escalacoes.id, e.id!)),
  );
  if (falta) ops.push(d.delete(i).where(eq(i.id, falta.id)));
  if (troca) ops.push(d.delete(s.substituicoes).where(eq(s.substituicoes.id, troca.id)));
  await d.batch(ops as [BatchItem<"pg">, ...BatchItem<"pg">[]]);
}

export async function atualizarEscalacao(
  id: number,
  dados: Partial<Pick<Escalacao, "pessoaId" | "backupPessoaId" | "origem" | "travada">>,
) {
  await db()
    .update(s.escalacoes)
    .set({ ...dados, atualizadoEm: sql`now()` })
    .where(eq(s.escalacoes.id, id));
}

/** Marca (ou desmarca) um domingo sem culto. Sem culto apaga a escala daquele dia. */
export async function definirCulto(data: DataISO, temCulto: boolean, observacao?: string | null) {
  const d = db();
  const upsert = d
    .insert(s.domingos)
    .values({ data, temCulto, observacao: observacao ?? null })
    .onConflictDoUpdate({ target: s.domingos.data, set: { temCulto, observacao: observacao ?? null } });
  if (temCulto) {
    await upsert;
  } else {
    await d.batch([upsert, d.delete(s.escalacoes).where(eq(s.escalacoes.data, data))]);
  }
}

export async function listarDomingosMarcados(inicio: DataISO, fim: DataISO) {
  return db()
    .select()
    .from(s.domingos)
    .where(and(gte(s.domingos.data, inicio), lte(s.domingos.data, fim)))
    .orderBy(asc(s.domingos.data));
}

/** Titulares com função e nome, para a agenda e as mensagens individuais. */
export async function escaladosComFuncao(inicio: DataISO, fim: DataISO, pessoaId?: number) {
  return db()
    .select({
      id: s.escalacoes.id,
      data: s.escalacoes.data,
      funcaoId: s.escalacoes.funcaoId,
      vaga: s.escalacoes.vaga,
      pessoaId: s.escalacoes.pessoaId,
      slug: s.funcoes.slug,
      funcao: s.funcoes.nome,
      emoji: s.funcoes.emoji,
      apelido: s.pessoas.apelido,
      nome: s.pessoas.nome,
    })
    .from(s.escalacoes)
    .innerJoin(s.funcoes, eq(s.funcoes.id, s.escalacoes.funcaoId))
    .innerJoin(s.pessoas, eq(s.pessoas.id, s.escalacoes.pessoaId))
    .where(
      and(
        gte(s.escalacoes.data, inicio),
        lte(s.escalacoes.data, fim),
        pessoaId === undefined ? undefined : eq(s.escalacoes.pessoaId, pessoaId),
      ),
    )
    .orderBy(asc(s.escalacoes.data), asc(s.funcoes.ordem));
}
