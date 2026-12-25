import type { Metadata } from "next";
import Link from "next/link";
import { RankedTable } from "@/components/ranked-table";
import { TimeChart } from "@/components/time-chart";
import { Totals } from "@/components/totals";
import { today } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { GAMES, isGame, type Game } from "@/lib/games";
import { getSuggestions, listLoads } from "@/lib/loads";
import { buildStats, isRange, RANGES, type Range } from "@/lib/stats";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Graphs | RoadTripper" };

type Search = { game?: string | string[]; range?: string | string[] };

export default async function Graphs({ searchParams }: { searchParams: Promise<Search> }) {
  const search = await searchParams;
  const db = getDb();
  const game: Game = isGame(search.game) ? search.game : getSuggestions(db).last?.game ?? "ats";
  const range: Range = isRange(search.range) ? search.range : "12m";
  const all = listLoads(db, game);
  const stats = buildStats(all, range, today());
  const href = (g: Game, r: Range) => `/graphs?game=${g}&range=${r}`;
  const g = GAMES[game];

  return (
    <>
      <div className="heading">
        <h1>Graphs</h1>
        <nav className="tabs" aria-label="Date range">
          {(Object.keys(RANGES) as Range[]).map((r) => (
            <Link key={r} href={href(game, r)} aria-current={r === range ? "page" : undefined}>{RANGES[r]}</Link>
          ))}
        </nav>
        <nav className="tabs" aria-label="Game">
          {(Object.keys(GAMES) as Game[]).map((k) => (
            <Link key={k} href={href(k, range)} aria-current={k === game ? "page" : undefined}>{GAMES[k].short}</Link>
          ))}
        </nav>
      </div>

      {stats.included.length === 0 ? (
        <div className="empty">
          <h2>{all.length ? `No ${g.short} loads in this range` : `No ${g.short} loads yet`}</h2>
          <p>{all.length ? "Pick a longer range to see your older loads." : "Log a delivery and its numbers show up here."}</p>
          {all.length
            ? <Link href={href(game, "all")} className="button">Show all time</Link>
            : <Link href="/loads/new" className="button">Log a load</Link>}
        </div>
      ) : (
        <>
          <Totals game={game} rows={stats.included} />
          <div className="charts">
            <TimeChart title="Revenue" measure="revenue" periods={stats.periods} game={game} />
            <TimeChart title={`Average rate per ${g.unitName} (CPM)`} measure="rate" periods={stats.periods} game={game} />
            <RankedTable title="Top lanes" column="Lane" items={stats.lanes} game={game} />
            <RankedTable title="Top load types" column="Load type" items={stats.cargo} game={game} />
            <RankedTable title="Top companies" column="Company" items={stats.companies} game={game}
              note="Each load counts for both its start and destination company." />
          </div>
        </>
      )}
    </>
  );
}
