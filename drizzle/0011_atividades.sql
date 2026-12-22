CREATE TABLE "atividades" (
	"id" serial PRIMARY KEY NOT NULL,
	"quando" timestamp with time zone DEFAULT now() NOT NULL,
	"coordenador_id" integer,
	"quem" text NOT NULL,
	"tipo" text NOT NULL,
	"acao" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "atividades" ADD CONSTRAINT "atividades_coordenador_id_coordenadores_id_fk" FOREIGN KEY ("coordenador_id") REFERENCES "public"."coordenadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "atividades_quando_idx" ON "atividades" USING btree ("quando");