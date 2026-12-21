CREATE TABLE "fundos_banner" (
	"id" serial PRIMARY KEY NOT NULL,
	"descricao" text NOT NULL,
	"origem" text NOT NULL,
	"imagem" text NOT NULL,
	"criado_em" timestamp with time zone DEFAULT now() NOT NULL
);
