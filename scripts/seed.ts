// Carrega as funções e as combinações permitidas (dados públicos, do REGRAS.md).
// Uso: npm run db:seed   (pode rodar várias vezes: atualiza sem duplicar)
import { config } from "dotenv";
config({ path: ".env.local" });

import { sql } from "drizzle-orm";
import { db, schema as s } from "../src/db/client";

const FUNCOES = [
  { slug: "escola-dominical", nome: "Escola Dominical", emoji: "📚", qtdPorDomingo: 1, ordem: 1 },
  { slug: "abertura", nome: "Abertura", emoji: "🎤", qtdPorDomingo: 1, ordem: 2 },
  { slug: "canticos", nome: "Cânticos", emoji: "🎶", qtdPorDomingo: 1, ordem: 3 },
  { slug: "ceia", nome: "Ceia", emoji: "🍞", qtdPorDomingo: 1, ordem: 4 },
  { slug: "ajudantes", nome: "Ajudantes", emoji: "🤝", qtdPorDomingo: 2, ordem: 5 },
  { slug: "oferta", nome: "Oferta", emoji: "💰", qtdPorDomingo: 1, ordem: 6 },
  { slug: "leitura", nome: "Leitura", emoji: "📜", qtdPorDomingo: 1, ordem: 7 },
  { slug: "mensagem", nome: "Mensagem", emoji: "✝️", qtdPorDomingo: 1, ordem: 8 },
];

const COMBINACOES: [string, string, "comum" | "permitida" | "rara"][] = [
  // Ceia aqui é "Ceia e Oferta": a Oferta segue a Ceia (mesma pessoa).
  ["ajudantes", "leitura", "comum"],
  ["leitura", "ceia", "rara"],
  ["abertura", "ceia", "permitida"],
  ["abertura", "ajudantes", "permitida"],
  ["abertura", "leitura", "permitida"],
  ["abertura", "canticos", "permitida"],
  ["escola-dominical", "mensagem", "rara"],
];

async function main() {
  const d = db();
  await d
    .insert(s.funcoes)
    .values(FUNCOES)
    .onConflictDoUpdate({
      target: s.funcoes.slug,
      set: {
        nome: sql`excluded.nome`,
        emoji: sql`excluded.emoji`,
        qtdPorDomingo: sql`excluded.qtd_por_domingo`,
        ordem: sql`excluded.ordem`,
      },
    });

  const ids = new Map((await d.select().from(s.funcoes)).map((f) => [f.slug, f.id]));
  const linhas = COMBINACOES.map(([a, b, frequencia]) => {
    const [x, y] = [ids.get(a)!, ids.get(b)!].sort((m, n) => m - n);
    return { funcaoA: x, funcaoB: y, frequencia };
  });
  await d.delete(s.combinacoes);
  await d.insert(s.combinacoes).values(linhas);

  // Ceia e Oferta andam juntas (REGRAS.md, seção 1): a preferência da Oferta é sempre a da Ceia.
  const [ceia, oferta] = [ids.get("ceia")!, ids.get("oferta")!];
  await d.execute(sql`
    delete from preferencias p
    where p.funcao_id = ${oferta}
      and not exists (select 1 from preferencias c where c.funcao_id = ${ceia} and c.pessoa_id = p.pessoa_id)`);
  await d.execute(sql`
    insert into preferencias (pessoa_id, funcao_id, nivel)
    select pessoa_id, ${oferta}, nivel from preferencias where funcao_id = ${ceia}
    on conflict (pessoa_id, funcao_id) do update set nivel = excluded.nivel`);

  console.log(`✅ ${FUNCOES.length} funções e ${linhas.length} combinações gravadas.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
