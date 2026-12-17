// Aplica db/schema.sql no banco de DATABASE_URL. Uso: npm run db:migrate
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("DATABASE_URL não definida: migração ignorada.");
  process.exit(0);
}

const sql = neon(url);
const comandos = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .split(/;\s*$/m)
  .map((c) => c.replace(/^\s*--.*$/gm, "").trim())
  .filter(Boolean);

for (const comando of comandos) await sql.query(comando);
console.log(`Schema aplicado (${comandos.length} comandos).`);
