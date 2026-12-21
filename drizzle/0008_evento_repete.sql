ALTER TABLE "eventos" ADD COLUMN "serie_id" text;--> statement-breakpoint
ALTER TABLE "eventos" ADD COLUMN "repeticao" text;--> statement-breakpoint
CREATE INDEX "eventos_serie_idx" ON "eventos" USING btree ("serie_id");