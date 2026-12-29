CREATE TABLE "links_acesso" (
	"id" serial PRIMARY KEY NOT NULL,
	"coordenador_id" integer NOT NULL,
	"token_hash" text NOT NULL,
	"criado_por" integer,
	"expira_em" timestamp with time zone NOT NULL,
	"usado_em" timestamp with time zone,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "links_acesso_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
ALTER TABLE "links_acesso" ADD CONSTRAINT "links_acesso_coordenador_id_coordenadores_id_fk" FOREIGN KEY ("coordenador_id") REFERENCES "public"."coordenadores"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "links_acesso" ADD CONSTRAINT "links_acesso_criado_por_coordenadores_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."coordenadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "links_acesso_coordenador_idx" ON "links_acesso" USING btree ("coordenador_id");