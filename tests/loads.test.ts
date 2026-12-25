import { beforeEach, describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { openDb, type Db } from "@/lib/db";
import { formatRate } from "@/lib/games";
import { parseLoad, parseNumber } from "@/lib/load-input";
import { createLoad, deleteLoad, getLoad, getSuggestions, listLoads, updateLoad } from "@/lib/loads";
import type { NewLoad } from "@/lib/schema";

const fields = {
  game: "ats", date: "2026-12-24", driver: "Tester", origin: "Reno", originCompany: "Wallbert",
  destination: "Elko", destinationCompany: "Voltison", cargo: "Lumber",
  distance: "300", rate: "", payout: "1,500.50",
};
const load: NewLoad = {
  game: "ats", date: "2026-12-24", driver: "Tester", origin: "Reno", originCompany: "Wallbert",
  destination: "Elko", destinationCompany: "Voltison", cargo: "Lumber", distance: 300, payoutCents: 150050,
};

describe("parseLoad", () => {
  it("accepts a payout", () => {
    expect(parseLoad(fields)).toEqual({ ok: true, load });
  });
  it("derives payout from rate and distance", () => {
    expect(parseLoad({ ...fields, payout: "", rate: "2.45" })).toMatchObject({ ok: true, load: { payoutCents: 73500 } });
  });
  it("reports every bad field together", () => {
    const r = parseLoad({ ...fields, game: "x", origin: " ", date: "2026-02-30", distance: "0", payout: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["date", "distance", "game", "origin", "payout"]);
  });
  it("rejects ambiguous numbers", () => {
    for (const bad of ["1.234,50", "12,34", "-5", "1e5", ""]) expect(parseNumber(bad)).toBeNull();
    expect(parseNumber("1,234.5")).toBe(1234.5);
  });
});

describe("storage", () => {
  let db: Db;
  beforeEach(() => { db = openDb(":memory:"); });

  it("creates, updates, filters and deletes", () => {
    const a = createLoad(db, load);
    createLoad(db, { ...load, game: "ets2", origin: "Berlin", date: "2026-12-25" });
    expect(listLoads(db).map((l) => l.origin)).toEqual(["Berlin", "Reno"]);
    expect(listLoads(db, "ats")).toHaveLength(1);
    expect(updateLoad(db, a.id, { ...load, cargo: "Steel" })?.cargo).toBe("Steel");
    expect(deleteLoad(db, a.id)).toBe(true);
    expect(getLoad(db, a.id)).toBeUndefined();
  });
  it("keeps suggestions separate per game", () => {
    createLoad(db, load);
    createLoad(db, { ...load, game: "ets2", origin: "Berlin", destination: "Praha" });
    const s = getSuggestions(db);
    expect(s.ats.cities).toEqual(["Elko", "Reno"]);
    expect(s.ets2.cities).toEqual(["Berlin", "Praha"]);
    expect(s.last).toEqual({ game: "ets2", driver: "Tester" });
  });
});

describe("output", () => {
  it("quotes CSV and defuses formulas", () => {
    const csv = toCsv([{ ...load, id: 1, createdAt: "", cargo: 'Pipe, 6"', driver: "=1+1" }]);
    expect(csv).toContain('"Pipe, 6"""');
    expect(csv).toContain(",'=1+1,");
  });
  it("formats rate per game unit", () => {
    expect(formatRate(73500, 300, "ats")).toBe("$2.45/mi");
    expect(formatRate(73500, 300, "ets2")).toBe("€2.45/km");
  });
});
