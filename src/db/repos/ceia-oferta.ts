import { sql } from "drizzle-orm";
import type { DataISO } from "@/domain/tipos";
import { db } from "../client";

// Configuração "Quem faz a Ceia também faz a Oferta" (src/domain/escala/juntas.ts).

async function ids() {
  const r = await db().execute(sql`select slug, id from funcoes where slug in ('ceia', 'oferta')`);
  const m = new Map((r.rows as { slug: string; id: number }[]).map((x) => [x.slug, Number(x.id)]));
  return { ceia: m.get("ceia"), oferta: m.get("oferta") };
}

/** Juntas: a preferência da Oferta passa a ser a da Ceia (quem não tem Ceia perde a da Oferta). */
export async function sincronizarPreferenciasDaOferta() {
  const { ceia, oferta } = await ids();
  if (!ceia || !oferta) return;
  await db().execute(sql`
    delete from preferencias p
    where p.funcao_id = ${oferta}
      and not exists (select 1 from preferencias c where c.funcao_id = ${ceia} and c.pessoa_id = p.pessoa_id)`);
  await db().execute(sql`
    insert into preferencias (pessoa_id, funcao_id, nivel)
    select pessoa_id, ${oferta}, nivel from preferencias where funcao_id = ${ceia}
    on conflict (pessoa_id, funcao_id) do update set nivel = excluded.nivel`);
}

/** Juntas: nos domingos a partir de `desde`, a Oferta fica com a pessoa e o backup da Ceia. Devolve quantos mudaram. */
export async function ofertaIgualACeiaDesde(desde: DataISO): Promise<number> {
  const { ceia, oferta } = await ids();
  if (!ceia || !oferta) return 0;
  const r = await db().execute(sql`
    update escalacoes o
    set pessoa_id = c.pessoa_id, backup_pessoa_id = c.backup_pessoa_id, atualizado_em = now()
    from escalacoes c
    where o.funcao_id = ${oferta} and c.funcao_id = ${ceia} and c.data = o.data and c.vaga = o.vaga
      and o.data >= ${desde}
      and (o.pessoa_id is distinct from c.pessoa_id or o.backup_pessoa_id is distinct from c.backup_pessoa_id)
    returning o.id`);
  return r.rows.length;
}
