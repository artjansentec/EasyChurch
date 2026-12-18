ALTER TABLE "agenda_eventos" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "envios" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "login_tokens" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "agenda_eventos" CASCADE;--> statement-breakpoint
DROP TABLE "envios" CASCADE;--> statement-breakpoint
DROP TABLE "login_tokens" CASCADE;--> statement-breakpoint
ALTER TABLE "coordenadores" ADD COLUMN "usuario" text NOT NULL;--> statement-breakpoint
ALTER TABLE "coordenadores" ADD COLUMN "senha_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "coordenadores" ADD COLUMN "tentativas" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "coordenadores" ADD COLUMN "bloqueado_ate" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "coordenadores" ADD CONSTRAINT "coordenadores_usuario_unique" UNIQUE("usuario");