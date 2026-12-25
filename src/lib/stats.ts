import { addDays } from "./dates";
import type { Load } from "./schema";

export const RANGES = {
  "30d": "Last 30 days",
  "13w": "Last 13 weeks",
  "12m": "Last 12 months",
  all: "All time",
} as const;

export type Range = keyof typeof RANGES;
export const isRange = (v: unknown): v is Range => typeof v === "string" && Object.hasOwn(RANGES, v);

export type Totals = { loads: number; distance: number; payoutCents: number };
export type Period = Totals & { key: string; label: string; title: string };
export type Ranked = Totals & { name: string };

const empty = (): Totals => ({ loads: 0, distance: 0, payoutCents: 0 });

function add(t: Totals, l: Load) {
  t.loads += 1;
  t.distance += l.distance;
  t.payoutCents += l.payoutCents;
}

const format = (date: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
const dayLabel = (d: string) => format(d, { month: "short", day: "numeric" });

const monthIndex = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) - 1;
const monthKey = (i: number) =>
  `${String(Math.floor(i / 12)).padStart(4, "0")}-${String((i % 12) + 1).padStart(2, "0")}`;

function dayBuckets(end: string, count: number, size: number) {
  const start = addDays(end, 1 - count * size);
  const periods: Period[] = Array.from({ length: count }, (_, i) => {
    const from = addDays(start, i * size);
    const to = addDays(from, size - 1);
    return {
      key: from, label: dayLabel(from),
      title: size === 1 ? dayLabel(from) : `${dayLabel(from)} to ${dayLabel(to)}`, ...empty(),
    };
  });
  const dayNumber = (d: string) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;
  return { periods, find: (date: string) => Math.floor((dayNumber(date) - dayNumber(start)) / size) };
}

function monthBuckets(first: number, last: number) {
  const periods: Period[] = Array.from({ length: last - first + 1 }, (_, i) => {
    const key = monthKey(first + i);
    return {
      key, label: format(`${key}-01`, { month: "short", year: "2-digit" }),
      title: format(`${key}-01`, { month: "long", year: "numeric" }), ...empty(),
    };
  });
  return { periods, find: (date: string) => monthIndex(date) - first };
}

function yearBuckets(first: number, last: number) {
  const periods: Period[] = Array.from({ length: last - first + 1 }, (_, i) => {
    const key = String(first + i);
    return { key, label: key, title: key, ...empty() };
  });
  return { periods, find: (date: string) => Number(date.slice(0, 4)) - first };
}

function buckets(rows: Load[], range: Range, end: string) {
  if (range === "30d") return dayBuckets(end, 30, 1);
  if (range === "13w") return dayBuckets(end, 13, 7);
  if (range === "12m") return monthBuckets(monthIndex(end) - 11, monthIndex(end));
  const dates = rows.map((r) => r.date).sort();
  const first = dates[0] ?? end;
  const last = dates.at(-1) ?? end;
  return monthIndex(last) - monthIndex(first) < 36
    ? monthBuckets(monthIndex(first), monthIndex(last))
    : yearBuckets(Number(first.slice(0, 4)), Number(last.slice(0, 4)));
}

/** Groups names regardless of case, showing the first spelling seen. */
function rank(rows: Load[], names: (l: Load) => string[]): Ranked[] {
  const groups = new Map<string, Ranked>();
  for (const row of rows) {
    const seen = new Set<string>();
    for (const name of names(row)) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      if (!groups.has(key)) groups.set(key, { name, ...empty() });
      add(groups.get(key)!, row);
    }
  }
  return [...groups.values()].sort((a, b) => b.payoutCents - a.payoutCents || a.name.localeCompare(b.name));
}

/** Rows must all be from one game: currencies and units don't mix. */
export function buildStats(rows: Load[], range: Range, end: string) {
  const { periods, find } = buckets(rows, range, end);
  const included = rows.filter((row) => {
    const period = periods[find(row.date)];
    if (period) add(period, row);
    return Boolean(period);
  });
  return {
    included,
    periods,
    lanes: rank(included, (l) => [`${l.origin} to ${l.destination}`]),
    cargo: rank(included, (l) => [l.cargo]),
    companies: rank(included, (l) => [l.originCompany, l.destinationCompany]),
  };
}

/** Round axis ticks from 0 to at least max. */
export function axisTicks(max: number): number[] {
  if (!(max > 0)) return [0, 1];
  const raw = max / 4;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw * (1 - 1e-9))!;
  const count = Math.ceil(max / step - 1e-9);
  return Array.from({ length: count + 1 }, (_, i) => Number((i * step).toPrecision(12)));
}
