import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const loads = sqliteTable(
  "loads",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    game: text("game", { enum: ["ats", "ets2"] }).notNull(),
    /** Delivery date, YYYY-MM-DD. */
    date: text("date").notNull(),
    driver: text("driver").notNull(),
    origin: text("origin").notNull(),
    originCompany: text("origin_company").notNull(),
    destination: text("destination").notNull(),
    destinationCompany: text("destination_company").notNull(),
    cargo: text("cargo").notNull(),
    /** Miles for ATS, kilometres for ETS2. */
    distance: real("distance").notNull(),
    /** US cents for ATS, euro cents for ETS2. Rate is derived from this. */
    payoutCents: integer("payout_cents").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (t) => [index("loads_game_date_idx").on(t.game, t.date)],
);

export type Load = typeof loads.$inferSelect;
export type NewLoad = Omit<typeof loads.$inferInsert, "id" | "createdAt">;
