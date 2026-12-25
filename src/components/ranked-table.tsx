import { formatMoney, formatRate, type Game } from "@/lib/games";
import type { Ranked } from "@/lib/stats";

const LIMIT = 8;

type Props = { title: string; column: string; note?: string; items: Ranked[]; game: Game };

export function RankedTable({ title, column, note, items, game }: Props) {
  const max = items[0]?.payoutCents || 1;
  return (
    <section className="chart" data-game={game}>
      <h2>{title}</h2>
      <p className="hint">
        {items.length > LIMIT ? `Top ${LIMIT} of ${items.length} by revenue.` : "Ranked by revenue."}
        {note && ` ${note}`}
      </p>
      <table className="ranked">
        <thead>
          <tr><th>{column}</th><th className="num">Loads</th><th className="num">Rate</th><th className="num">Revenue</th></tr>
        </thead>
        <tbody>
          {items.slice(0, LIMIT).map((item) => (
            <tr key={item.name}>
              <td>{item.name}<i className="rank-bar" style={{ width: `${(item.payoutCents / max) * 100}%` }} /></td>
              <td className="num">{item.loads}</td>
              <td className="num">{formatRate(item.payoutCents, item.distance, game)}</td>
              <td className="num">{formatMoney(item.payoutCents, game)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
