CREATE TABLE "convites_agenda" (
	"id" serial PRIMARY KEY NOT NULL,
	"data" date NOT NULL,
	"funcao_id" integer NOT NULL,
	"vaga" smallint NOT NULL,
	"pessoa_id" integer,
	"google_event_id" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "convites_agenda" ADD CONSTRAINT "convites_agenda_funcao_id_funcoes_id_fk" FOREIGN KEY ("funcao_id") REFERENCES "public"."funcoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "convites_agenda" ADD CONSTRAINT "convites_agenda_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "convite_vaga_uq" ON "convites_agenda" USING btree ("data","funcao_id","vaga");