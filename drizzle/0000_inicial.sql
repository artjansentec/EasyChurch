CREATE TYPE "public"."frequencia" AS ENUM('comum', 'permitida', 'rara');--> statement-breakpoint
CREATE TYPE "public"."nivel" AS ENUM('gosta', 'pode', 'nunca');--> statement-breakpoint
CREATE TYPE "public"."origem" AS ENUM('auto', 'manual', 'substituicao');--> statement-breakpoint
CREATE TYPE "public"."permissao" AS ENUM('admin', 'escala', 'consulta');--> statement-breakpoint
CREATE TABLE "agenda_eventos" (
	"escalacao_id" integer PRIMARY KEY NOT NULL,
	"google_event_id" text NOT NULL,
	"pessoa_id" integer
);
--> statement-breakpoint
CREATE TABLE "combinacoes" (
	"funcao_a" integer NOT NULL,
	"funcao_b" integer NOT NULL,
	"frequencia" "frequencia" NOT NULL,
	CONSTRAINT "combinacoes_funcao_a_funcao_b_pk" PRIMARY KEY("funcao_a","funcao_b")
);
--> statement-breakpoint
CREATE TABLE "config" (
	"chave" text PRIMARY KEY NOT NULL,
	"valor" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coordenadores" (
	"id" serial PRIMARY KEY NOT NULL,
	"pessoa_id" integer NOT NULL,
	"email_login" text NOT NULL,
	"telefone_whatsapp" text,
	"permissao" "permissao" DEFAULT 'escala' NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	CONSTRAINT "coordenadores_pessoa_id_unique" UNIQUE("pessoa_id"),
	CONSTRAINT "coordenadores_email_login_unique" UNIQUE("email_login"),
	CONSTRAINT "coordenadores_telefone_whatsapp_unique" UNIQUE("telefone_whatsapp")
);
--> statement-breakpoint
CREATE TABLE "domingos" (
	"data" date PRIMARY KEY NOT NULL,
	"tem_culto" boolean DEFAULT true NOT NULL,
	"observacao" text
);
--> statement-breakpoint
CREATE TABLE "envios" (
	"id" serial PRIMARY KEY NOT NULL,
	"tipo" text NOT NULL,
	"referencia" text NOT NULL,
	"destinatario" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "escalacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"data" date NOT NULL,
	"funcao_id" integer NOT NULL,
	"vaga" smallint DEFAULT 1 NOT NULL,
	"pessoa_id" integer,
	"backup_pessoa_id" integer,
	"origem" "origem" DEFAULT 'auto' NOT NULL,
	"travada" boolean DEFAULT false NOT NULL,
	"atualizado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "eventos" (
	"id" serial PRIMARY KEY NOT NULL,
	"titulo" text NOT NULL,
	"inicio" timestamp with time zone NOT NULL,
	"local" text,
	"descricao" text,
	"imagem_url" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "funcoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"nome" text NOT NULL,
	"emoji" text NOT NULL,
	"qtd_por_domingo" smallint DEFAULT 1 NOT NULL,
	"ordem" smallint NOT NULL,
	"ativa" boolean DEFAULT true NOT NULL,
	CONSTRAINT "funcoes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "indisponibilidades" (
	"id" serial PRIMARY KEY NOT NULL,
	"pessoa_id" integer NOT NULL,
	"inicio" date NOT NULL,
	"fim" date NOT NULL,
	"motivo_interno" text,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "login_tokens" (
	"hash" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"expira_em" timestamp with time zone NOT NULL,
	"usado_em" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "pessoas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"apelido" text NOT NULL,
	"telefone" text,
	"email" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "preferencias" (
	"pessoa_id" integer NOT NULL,
	"funcao_id" integer NOT NULL,
	"nivel" "nivel" NOT NULL,
	CONSTRAINT "preferencias_pessoa_id_funcao_id_pk" PRIMARY KEY("pessoa_id","funcao_id")
);
--> statement-breakpoint
CREATE TABLE "substituicoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"escalacao_id" integer NOT NULL,
	"saiu_pessoa_id" integer,
	"entrou_pessoa_id" integer,
	"criado_por" integer,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "agenda_eventos" ADD CONSTRAINT "agenda_eventos_escalacao_id_escalacoes_id_fk" FOREIGN KEY ("escalacao_id") REFERENCES "public"."escalacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "agenda_eventos" ADD CONSTRAINT "agenda_eventos_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combinacoes" ADD CONSTRAINT "combinacoes_funcao_a_funcoes_id_fk" FOREIGN KEY ("funcao_a") REFERENCES "public"."funcoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "combinacoes" ADD CONSTRAINT "combinacoes_funcao_b_funcoes_id_fk" FOREIGN KEY ("funcao_b") REFERENCES "public"."funcoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coordenadores" ADD CONSTRAINT "coordenadores_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "escalacoes" ADD CONSTRAINT "escalacoes_funcao_id_funcoes_id_fk" FOREIGN KEY ("funcao_id") REFERENCES "public"."funcoes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "escalacoes" ADD CONSTRAINT "escalacoes_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "escalacoes" ADD CONSTRAINT "escalacoes_backup_pessoa_id_pessoas_id_fk" FOREIGN KEY ("backup_pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "indisponibilidades" ADD CONSTRAINT "indisponibilidades_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preferencias" ADD CONSTRAINT "preferencias_pessoa_id_pessoas_id_fk" FOREIGN KEY ("pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "preferencias" ADD CONSTRAINT "preferencias_funcao_id_funcoes_id_fk" FOREIGN KEY ("funcao_id") REFERENCES "public"."funcoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "substituicoes" ADD CONSTRAINT "substituicoes_escalacao_id_escalacoes_id_fk" FOREIGN KEY ("escalacao_id") REFERENCES "public"."escalacoes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "substituicoes" ADD CONSTRAINT "substituicoes_saiu_pessoa_id_pessoas_id_fk" FOREIGN KEY ("saiu_pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "substituicoes" ADD CONSTRAINT "substituicoes_entrou_pessoa_id_pessoas_id_fk" FOREIGN KEY ("entrou_pessoa_id") REFERENCES "public"."pessoas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "substituicoes" ADD CONSTRAINT "substituicoes_criado_por_coordenadores_id_fk" FOREIGN KEY ("criado_por") REFERENCES "public"."coordenadores"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "envio_uq" ON "envios" USING btree ("tipo","referencia","destinatario");--> statement-breakpoint
CREATE UNIQUE INDEX "escalacao_vaga_uq" ON "escalacoes" USING btree ("data","funcao_id","vaga");--> statement-breakpoint
CREATE INDEX "escalacao_pessoa_idx" ON "escalacoes" USING btree ("pessoa_id","data");--> statement-breakpoint
CREATE INDEX "indisp_pessoa_idx" ON "indisponibilidades" USING btree ("pessoa_id","inicio");