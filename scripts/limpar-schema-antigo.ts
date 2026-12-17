// Remove as tabelas do primeiro rascunho (db/schema.sql, aplicado em 17/12/2026),
// que têm nomes iguais aos do schema atual mas formato diferente (ex.: funcoes.id TEXT).
// Só age se encontrar esse formato antigo E nenhuma pessoa cadastrada.
// Roda antes das migrações: npm run db:migrate
import { config } from "dotenv";
config({ path: ".env.local" });

import { Client } from "pg";

const ANTIGAS = [
  "lembretes_enviados",
  "coordenadores",
  "eventos",
  "escalas",
  "domingos",
  "indisponibilidades",
  "combinacoes_permitidas",
  "preferencias",
  "funcoes",
  "pessoas",
];

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.log("DATABASE_URL não definida: nada a limpar.");
    return;
  }
  const c = new Client({ connectionString: url });
  await c.connect();
  try {
    const { rows } = await c.query(
      `select data_type from information_schema.columns
       where table_schema = 'public' and table_name = 'funcoes' and column_name = 'id'`,
    );
    if (rows[0]?.data_type !== "text") {
      console.log("Schema antigo não encontrado: nada a limpar.");
      return;
    }
    const { rows: p } = await c.query("select count(*)::int as n from pessoas");
    if (p[0].n > 0) {
      throw new Error(
        `Schema antigo tem ${p[0].n} pessoa(s) cadastrada(s). Limpeza cancelada para não perder dados.`,
      );
    }
    await c.query(`drop table if exists ${ANTIGAS.join(", ")} cascade`);
    console.log(`Schema antigo removido (${ANTIGAS.length} tabelas, sem pessoas cadastradas).`);
  } finally {
    await c.end();
  }
}

main().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
