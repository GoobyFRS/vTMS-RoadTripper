import Link from "next/link";
import { getDb } from "@/lib/db";
import { formatDistance, formatMoney, formatRate, GAMES, isGame, type Game } from "@/lib/games";
import { listLoads } from "@/lib/loads";
import type { Load } from "@/lib/schema";

export const dynamic = "force-dynamic";

function Totals({ game, rows }: { game: Game; rows: Load[] }) {
  const own = rows.filter((r) => r.game === game);
  if (!own.length) return null;
  const distance = own.reduce((n, r) => n + r.distance, 0);
  const payout = own.reduce((n, r) => n + r.payoutCents, 0);
  return (
    <p className="totals" data-game={game}>
      <strong>{GAMES[game].name}</strong>
      <span>{own.length} {own.length === 1 ? "load" : "loads"}</span>
      <span>{formatDistance(distance, game)}</span>
      <span>{formatMoney(payout, game)}</span>
      <span>{formatRate(payout, distance, game)} average</span>
    </p>
  );
}

export default async function Home({ searchParams }: { searchParams: Promise<{ game?: string | string[] }> }) {
  const { game: rawGame } = await searchParams;
  const game = isGame(rawGame) ? rawGame : undefined;
  const rows = listLoads(getDb(), game);
  const tabs: { label: string; value?: Game }[] = [
    { label: "All loads" },
    { label: "ATS", value: "ats" },
    { label: "ETS2", value: "ets2" },
  ];

  return (
    <>
      <div className="heading">
        <h1>Loads</h1>
        <nav className="tabs" aria-label="Filter by game">
          {tabs.map((t) => (
            <Link key={t.label} href={t.value ? `/?game=${t.value}` : "/"} aria-current={t.value === game ? "page" : undefined}>
              {t.label}
            </Link>
          ))}
        </nav>
        {rows.length > 0 && (
          <a className="quiet" href={game ? `/export?game=${game}` : "/export"} download>Export CSV</a>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="empty">
          <h2>{game ? `No ${GAMES[game].short} loads yet` : "No loads yet"}</h2>
          <p>Log your last delivery to start your company record.</p>
          <Link href="/loads/new" className="button">Log a load</Link>
        </div>
      ) : (
        <>
          <Totals game="ats" rows={rows} />
          <Totals game="ets2" rows={rows} />
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Load list">
            <table>
              <thead>
                <tr>
                  <th>Date</th><th>Start</th><th>Destination</th><th>Load type</th><th>Driver</th>
                  <th className="num">Distance</th><th className="num">Rate</th><th className="num">Payout</th>
                  <th><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((l) => (
                  <tr key={l.id}>
                    <td className="nowrap"><span className="shield" data-game={l.game}>{GAMES[l.game].short}</span>{l.date}</td>
                    <td><b>{l.origin}</b><small>{l.originCompany}</small></td>
                    <td><b>{l.destination}</b><small>{l.destinationCompany}</small></td>
                    <td>{l.cargo}</td>
                    <td>{l.driver}</td>
                    <td className="num">{formatDistance(l.distance, l.game)}</td>
                    <td className="num">{formatRate(l.payoutCents, l.distance, l.game)}</td>
                    <td className="num">{formatMoney(l.payoutCents, l.game)}</td>
                    <td><Link href={`/loads/${l.id}`} aria-label={`Edit ${l.origin} to ${l.destination}, ${l.date}`}>Edit</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
