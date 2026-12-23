CREATE TABLE "mensagens_bot" (
	"id" text PRIMARY KEY NOT NULL,
	"recebida_em" timestamp with time zone DEFAULT now() NOT NULL
);
