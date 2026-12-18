import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type DB = NeonHttpDatabase<typeof schema>;

let instancia: DB | undefined;

function ehLocal(url: string) {
  const host = new URL(url).hostname;
  return host === "localhost" || host === "127.0.0.1";
}

/**
 * Produção: conexão HTTP com o Neon (sem pool, ideal para serverless).
 * Gravações em várias tabelas usam db.batch([...]), que roda numa transação.
 *
 * Desenvolvimento com Postgres local (DATABASE_URL em localhost): driver `pg`.
 * Aqui o batch roda as operações em sequência (sem transação), o que basta para testar.
 */
export function db(): DB {
  if (instancia) return instancia;
  // Só a DATABASE_URL: scripts de banco (migração e funções) rodam sem as demais variáveis.
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definida.");
  if (ehLocal(url)) {
    const local = drizzlePg(new Pool({ connectionString: url }), { schema, casing: "snake_case" });
    Object.assign(local, {
      batch: async (ops: PromiseLike<unknown>[]) => {
        const r = [];
        for (const op of ops) r.push(await op);
        return r;
      },
    });
    instancia = local as unknown as DB;
  } else {
    instancia = drizzle(neon(url), { schema, casing: "snake_case" });
  }
  return instancia;
}

export { schema };
