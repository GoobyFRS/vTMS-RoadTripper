import { desc, eq } from "drizzle-orm";
import type { Db } from "./db";
import type { Game } from "./games";
import { loads, type Load, type NewLoad } from "./schema";

export function listLoads(db: Db, game?: Game): Load[] {
  return db
    .select()
    .from(loads)
    .where(game ? eq(loads.game, game) : undefined)
    .orderBy(desc(loads.date), desc(loads.id))
    .all();
}

export const getLoad = (db: Db, id: number): Load | undefined =>
  db.select().from(loads).where(eq(loads.id, id)).get();

export const createLoad = (db: Db, load: NewLoad): Load =>
  db.insert(loads).values(load).returning().get();

export const updateLoad = (db: Db, id: number, load: NewLoad): Load | undefined =>
  db.update(loads).set(load).where(eq(loads.id, id)).returning().get();

export const deleteLoad = (db: Db, id: number): boolean =>
  db.delete(loads).where(eq(loads.id, id)).run().changes > 0;

export type Suggestions = Record<Game, { cities: string[]; companies: string[]; cargo: string[] }> & {
  drivers: string[];
  last?: { game: Game; driver: string };
};

/** Past values for autocomplete. Cities, companies and cargo stay per game. */
export function getSuggestions(db: Db): Suggestions {
  const rows = db.select().from(loads).orderBy(desc(loads.id)).all();
  const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));
  const forGame = (game: Game) => {
    const own = rows.filter((r) => r.game === game);
    return {
      cities: unique(own.flatMap((r) => [r.origin, r.destination])),
      companies: unique(own.flatMap((r) => [r.originCompany, r.destinationCompany])),
      cargo: unique(own.map((r) => r.cargo)),
    };
  };
  return {
    ats: forGame("ats"),
    ets2: forGame("ets2"),
    drivers: unique(rows.map((r) => r.driver)),
    last: rows[0] && { game: rows[0].game, driver: rows[0].driver },
  };
}
