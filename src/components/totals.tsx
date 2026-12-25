import { formatDistance, formatMoney, formatRate, GAMES, type Game } from "@/lib/games";
import type { Load } from "@/lib/schema";

export function Totals({ game, rows }: { game: Game; rows: Load[] }) {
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
