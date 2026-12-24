export const GAMES = {
  ats: { name: "American Truck Simulator", short: "ATS", unit: "mi", unitName: "mile", unitPlural: "miles", currency: "USD", symbol: "$" },
  ets2: { name: "Euro Truck Simulator 2", short: "ETS2", unit: "km", unitName: "km", unitPlural: "km", currency: "EUR", symbol: "€" },
} as const;

export type Game = keyof typeof GAMES;

export const isGame = (v: unknown): v is Game => v === "ats" || v === "ets2";

export function formatMoney(cents: number, game: Game): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: GAMES[game].currency,
  }).format(cents / 100);
}

export function formatDistance(distance: number, game: Game): string {
  return `${distance.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${GAMES[game].unit}`;
}

export function formatRate(payoutCents: number, distance: number, game: Game): string {
  if (distance <= 0) return "–";
  return `${formatMoney(payoutCents / distance, game)}/${GAMES[game].unit}`;
}
