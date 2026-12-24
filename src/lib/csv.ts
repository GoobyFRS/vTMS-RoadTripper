import { GAMES } from "./games";
import type { Load } from "./schema";

const HEADER = [
  "id", "game", "date", "driver", "start_location", "start_company", "destination",
  "destination_company", "load_type", "distance", "distance_unit", "rate", "payout", "currency",
];

function cell(value: string | number): string {
  let s = String(value);
  // Stops spreadsheets from running user-entered text as a formula.
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export function toCsv(rows: Load[]): string {
  const lines = rows.map((l) => [
    l.id, GAMES[l.game].short, l.date, l.driver, l.origin, l.originCompany, l.destination,
    l.destinationCompany, l.cargo, l.distance, GAMES[l.game].unit,
    (l.payoutCents / 100 / l.distance).toFixed(2), (l.payoutCents / 100).toFixed(2),
    GAMES[l.game].currency,
  ]);
  return [HEADER, ...lines].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
