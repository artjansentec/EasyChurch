import { z } from "zod";

// Variáveis de ambiente validadas. Ver .env.example e a seção 10 da ARQUITETURA.md.

const esquema = z.object({
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET precisa de pelo menos 32 caracteres"),
  /** Na Vercel, se não for definida, usa o domínio de produção do projeto. */
  APP_URL: z.string().url().default("http://localhost:3000"),
  /** E-mail do primeiro administrador: ao entrar com Google ele vira coordenador admin. */
  ADMIN_EMAIL: z.string().email().optional(),
  ENCRYPTION_KEY: z.string().min(32).optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  CRON_SECRET: z.string().optional(),
  WHATSAPP_TOKEN: z.string().optional(),
  WHATSAPP_PHONE_ID: z.string().optional(),
  WHATSAPP_APP_SECRET: z.string().optional(),
  WHATSAPP_VERIFY_TOKEN: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type Env = z.infer<typeof esquema>;

let cache: Env | undefined;

/** Lida na primeira chamada, para o build não falhar sem as variáveis. */
export function env(): Env {
  if (cache) return cache;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const r = esquema.safeParse({
    ...process.env,
    APP_URL: process.env.APP_URL || (vercel ? `https://${vercel}` : undefined),
  });
  if (!r.success) {
    const erros = r.error.issues.map((i) => `- ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Variáveis de ambiente inválidas:\n${erros}`);
  }
  cache = r.data;
  return cache;
}
