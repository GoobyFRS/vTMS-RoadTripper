import { z } from "zod";
import type { NewLoad } from "./schema";

const NUMBER = /^(\d+|\d{1,3}(,\d{3})+)(\.\d+)?$/;

/** Parses "1,234.50" or "1234.5". Returns null for anything ambiguous. */
export function parseNumber(raw: string): number | null {
  const s = raw.trim();
  if (!NUMBER.test(s)) return null;
  return Number(s.replaceAll(",", ""));
}

function isRealDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(s);
}

const text = (label: string) =>
  z.string().trim().min(1, `Enter ${label}.`).max(80, "Use 80 characters or fewer.");

const schema = z.object({
  game: z.enum(["ats", "ets2"], { error: "Pick a game." }),
  date: z.string().refine(isRealDate, "Enter a valid date."),
  driver: text("a driver"),
  origin: text("a start location"),
  originCompany: text("a start company"),
  destination: text("a destination"),
  destinationCompany: text("a destination company"),
  cargo: text("a load type"),
  distance: z.string(),
  rate: z.string(),
  payout: z.string(),
});

export type LoadFields = z.input<typeof schema>;
export type FieldErrors = Partial<Record<keyof LoadFields, string>>;
export type ParseResult = { ok: true; load: NewLoad } | { ok: false; errors: FieldErrors };

/** Payout is stored; rate only fills in payout when payout is blank. */
export function parseLoad(raw: Record<string, unknown>): ParseResult {
  const errors: FieldErrors = {};
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof LoadFields;
      errors[key] ??= issue.message;
    }
  }

  const str = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string).trim() : "");

  const distance = parseNumber(str("distance"));
  if (distance === null || distance <= 0 || distance > 100_000) {
    errors.distance = "Enter a distance above 0, like 512.";
  }

  let payout: number | null = null;
  if (str("payout")) {
    payout = parseNumber(str("payout"));
    if (payout === null) errors.payout = "Enter an amount, like 1,850.00.";
  } else if (str("rate")) {
    const rate = parseNumber(str("rate"));
    if (rate === null) errors.rate = "Enter a rate, like 2.45.";
    else if (distance !== null) payout = rate * distance;
  } else {
    errors.payout = "Enter a payout or a rate.";
  }
  if (payout !== null && payout > 1_000_000_000) errors.payout = "That payout is too large.";

  if (!parsed.success || Object.keys(errors).length || distance === null || payout === null) {
    return { ok: false, errors };
  }
  const { rate: _rate, payout: _payout, distance: _distance, ...rest } = parsed.data;
  return { ok: true, load: { ...rest, distance, payoutCents: Math.round(payout * 100) } };
}
