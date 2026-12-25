import { describe, expect, it } from "vitest";
import type { Load } from "@/lib/schema";
import { axisTicks, buildStats } from "@/lib/stats";

let id = 0;
const load = (date: string, over: Partial<Load> = {}): Load => ({
  id: ++id, game: "ats", date, driver: "T", origin: "Reno", originCompany: "A", destination: "Elko",
  destinationCompany: "B", cargo: "Lumber", distance: 100, payoutCents: 20000, createdAt: "", ...over,
});
const END = "2026-12-24";

describe("buildStats periods", () => {
  it("includes only the edges of each range", () => {
    const count = (range: "30d" | "13w" | "12m", dates: string[]) =>
      buildStats(dates.map((d) => load(d)), range, END).included.map((l) => l.date);
    expect(count("30d", ["2026-11-24", "2026-11-25", END, "2026-12-25"])).toEqual(["2026-11-25", END]);
    expect(count("13w", ["2026-09-24", "2026-09-25", END])).toEqual(["2026-09-25", END]);
    expect(count("12m", ["2025-12-31", "2026-01-01", END, "2027-01-01"])).toEqual(["2026-01-01", END]);
  });
  it("keeps empty periods and puts loads in the right one", () => {
    const { periods } = buildStats([load("2026-03-31"), load("2026-03-01")], "12m", END);
    expect(periods).toHaveLength(12);
    expect(periods.map((p) => p.loads)).toEqual([0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(periods[2]).toMatchObject({ key: "2026-03", payoutCents: 40000, distance: 200 });
  });
  it("switches all time from months to years on long histories", () => {
    expect(buildStats([load("2024-01-05"), load(END)], "all", END).periods).toHaveLength(36);
    expect(buildStats([load("2023-12-31"), load(END)], "all", END).periods.map((p) => p.key))
      .toEqual(["2023", "2024", "2025", "2026"]);
    expect(buildStats([], "all", END).included).toEqual([]);
  });
});

describe("buildStats rankings", () => {
  it("ranks by revenue, ignores case, keeps lane direction", () => {
    const s = buildStats([
      load(END), load(END, { origin: "RENO", cargo: "lumber" }),
      load(END, { origin: "Elko", destination: "Reno", payoutCents: 90000 }),
    ], "30d", END);
    expect(s.lanes.map((l) => [l.name, l.loads])).toEqual([["Elko to Reno", 1], ["Reno to Elko", 2]]);
    expect(s.cargo).toHaveLength(1);
  });
  it("counts a company once when it is both ends", () => {
    const s = buildStats([load(END, { destinationCompany: "a" })], "30d", END);
    expect(s.companies).toMatchObject([{ name: "A", loads: 1, payoutCents: 20000 }]);
  });
});

it("makes round axis ticks that cover the maximum", () => {
  expect(axisTicks(1300)).toEqual([0, 500, 1000, 1500]);
  expect(axisTicks(0.3)).toEqual([0, 0.1, 0.2, 0.3]);
  expect(axisTicks(0)).toEqual([0, 1]);
});
