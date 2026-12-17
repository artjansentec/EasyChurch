import { neon } from "@neondatabase/serverless";

/** Cliente SQL do Neon. A URL vem da variável DATABASE_URL (criada pela integração Neon na Vercel). */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  return neon(url);
}
