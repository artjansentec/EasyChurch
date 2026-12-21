CREATE TABLE "avisos_enviados" (
	"chave" text PRIMARY KEY NOT NULL,
	"coordenador_id" integer,
	"nome" text NOT NULL,
	"enviado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "avisos_enviados" ADD CONSTRAINT "avisos_enviados_coordenador_id_coordenadores_id_fk" FOREIGN KEY ("coordenador_id") REFERENCES "public"."coordenadores"("id") ON DELETE set null ON UPDATE no action;