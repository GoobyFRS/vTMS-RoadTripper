# vTMS-RoadTripper

Custom Virtual Trucker Management System for American Truck Simulator and Euro Truck Simulator 2.

## Run

Needs Node 22.12 or newer.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:3000. Loads are stored in `data/vtms.db`; set `DATABASE_FILE` to move it.

There is no login yet, so the server only listens on this computer. Don't expose it to the internet.

## Data

- ATS loads use USD and miles. ETS2 loads use EUR and kilometres.
- Payout is stored. Rate (CPM) is payout divided by distance.

## Commands

| Command | Does |
|---|---|
| `npm test` | Run tests |
| `npm run typecheck` | Check types |
| `npm run build` | Production build |
| `npm run db:generate` | Create a migration after editing `src/lib/schema.ts` |

## Roadmap

1. Load log: form, list, edit, delete, CSV export (done)
2. Graphs: revenue, CPM, top lanes, cargo, companies (done)
3. Discord: login, `/logjob`, delivery posts, leaderboard
4. Telemetry companion: log jobs automatically with `trucksim-telemetry`
