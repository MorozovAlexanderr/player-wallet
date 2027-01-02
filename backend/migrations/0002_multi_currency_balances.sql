CREATE TABLE "balances" (
	"player_id" uuid NOT NULL,
	"currency" "currency" NOT NULL,
	"balance" bigint NOT NULL,
	CONSTRAINT "balances_player_id_currency_pk" PRIMARY KEY("player_id","currency"),
	CONSTRAINT "balances_within_safe_range" CHECK ("balances"."balance" between 0 and 9007199254740991)
);
--> statement-breakpoint
INSERT INTO "balances" ("player_id", "currency", "balance") SELECT "id", "currency", "balance" FROM "players";--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "currency" "currency";--> statement-breakpoint
ALTER TABLE "transactions" DISABLE TRIGGER "transactions_append_only";--> statement-breakpoint
UPDATE "transactions" SET "currency" = "players"."currency" FROM "players" WHERE "players"."id" = "transactions"."player_id";--> statement-breakpoint
ALTER TABLE "transactions" ENABLE TRIGGER "transactions_append_only";--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "currency" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "balances" ADD CONSTRAINT "balances_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_player_id_currency_balances_player_id_currency_fk" FOREIGN KEY ("player_id","currency") REFERENCES "public"."balances"("player_id","currency") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" DROP CONSTRAINT "players_balance_within_safe_range";--> statement-breakpoint
ALTER TABLE "players" DROP COLUMN "currency";--> statement-breakpoint
ALTER TABLE "players" DROP COLUMN "balance";
