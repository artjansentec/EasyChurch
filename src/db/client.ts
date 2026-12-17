import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { env } from "@/lib/env";
import * as schema from "./schema";

export type DB = NeonHttpDatabase<typeof schema>;

let instancia: DB | undefined;

/**
 * Conexão HTTP com o Neon: sem pool, ideal para funções serverless.
 * Gravações em várias tabelas usam db.batch([...]), que roda numa transação.
 */
export function db(): DB {
  instancia ??= drizzle(neon(env().DATABASE_URL), { schema, casing: "snake_case" });
  return instancia;
}

export { schema };
