import type { NextRequest } from "next/server";
import { toCsv } from "@/lib/csv";
import { getDb } from "@/lib/db";
import { isGame } from "@/lib/games";
import { listLoads } from "@/lib/loads";

export function GET(req: NextRequest) {
  const game = req.nextUrl.searchParams.get("game");
  return new Response(toCsv(listLoads(getDb(), isGame(game) ? game : undefined)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="loads.csv"',
      "Cache-Control": "no-store",
    },
  });
}
