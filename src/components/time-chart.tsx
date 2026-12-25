"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatMoney, formatRate, GAMES, type Game } from "@/lib/games";
import { axisTicks, type Period } from "@/lib/stats";

type Props = { title: string; measure: "revenue" | "rate"; periods: Period[]; game: Game };

const HEIGHT = 260;
const PAD = { top: 26, right: 16, bottom: 30, left: 60 };

export function TimeChart({ title, measure, periods, game }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [width, setWidth] = useState(560);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(() => setWidth(Math.max(240, el.clientWidth)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Rate has no value in a period without loads; revenue is genuinely zero.
  const values = periods.map((p) =>
    measure === "revenue" ? p.payoutCents / 100 : p.distance ? p.payoutCents / 100 / p.distance : null,
  );
  const text = (p: Period) =>
    measure === "revenue" ? formatMoney(p.payoutCents, game) : formatRate(p.payoutCents, p.distance, game);

  const ticks = axisTicks(Math.max(0, ...values.map((v) => v ?? 0)));
  const top = ticks.at(-1)!;
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = plotW / periods.length;
  const x = (i: number) => PAD.left + slot * (i + 0.5);
  const y = (v: number) => PAD.top + plotH * (1 - v / top);
  const base = PAD.top + plotH;
  const barW = Math.max(2, Math.min(24, slot - 2, slot * 0.7));
  const every = Math.ceil(56 / slot);

  const tick = (v: number) =>
    GAMES[game].symbol +
    v.toLocaleString("en-US", measure === "revenue" && top >= 10_000
      ? { notation: "compact" }
      : { minimumFractionDigits: ticks[1]! < 1 ? 2 : 0, maximumFractionDigits: 2 });

  // One direct label: the best period for revenue, the latest for rate.
  const labelled = measure === "revenue"
    ? values.indexOf(Math.max(...values.map((v) => v ?? 0)))
    : values.findLastIndex((v) => v !== null);

  // Sit under the point when the line comes down to it, so they don't cross.
  const latest = values[labelled] ?? 0;
  const before = values.slice(Math.max(0, labelled - 2), Math.max(0, labelled)).filter((v) => v !== null);
  const labelBelow = measure === "rate" && before.reduce((n, v) => n + v - latest, 0) > 0;

  let pen = "M";
  const line = values.map((v, i) => {
    if (v === null) { pen = "M"; return ""; }
    const d = `${pen}${x(i)} ${y(v)}`;
    pen = "L";
    return d;
  }).join("");

  function point(e: PointerEvent<SVGSVGElement>) {
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left - PAD.left;
    setActive(Math.max(0, Math.min(periods.length - 1, Math.floor(px / slot))));
  }
  function key(e: KeyboardEvent) {
    const last = periods.length - 1;
    const from = active ?? last;
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: last }[e.key];
    if (e.key === "Escape") setActive(null);
    if (to === undefined) return;
    e.preventDefault();
    setActive(Math.max(0, Math.min(last, to)));
  }

  const current = active === null ? undefined : periods[active];
  const anchor = (i: number) => (x(i) < 80 ? "start" : x(i) > width - 60 ? "end" : "middle");

  return (
    <section className="chart" data-game={game}>
      <h2 id={titleId}>{title}</h2>
      <div className="plot" ref={box}>
        <svg
          width={width} height={HEIGHT} tabIndex={0} role="group" aria-labelledby={titleId}
          aria-description="Use the arrow keys to read each period."
          onPointerMove={point} onPointerDown={point} onPointerLeave={() => setActive(null)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setActive(periods.length - 1)}
          onBlur={() => setActive(null)} onKeyDown={key}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line className={t === 0 ? "axis" : "gridline"} x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} />
              <text className="tick" x={PAD.left - 10} y={y(t) + 5} textAnchor="end">{tick(t)}</text>
            </g>
          ))}
          {periods.map((p, i) => (periods.length - 1 - i) % every === 0 && (
            <text key={p.key} className="tick" x={x(i)} y={HEIGHT - 8} textAnchor="middle">{p.label}</text>
          ))}
          {measure === "revenue"
            ? values.map((v, i) => {
                if (!v) return null;
                const r = Math.min(4, barW / 2, base - y(v));
                const l = x(i) - barW / 2;
                return (
                  <path key={periods[i]!.key} className="bar" data-active={i === active || undefined}
                    d={`M${l} ${base}V${y(v) + r}q0 ${-r} ${r} ${-r}h${barW - 2 * r}q${r} 0 ${r} ${r}V${base}z`} />
                );
              })
            : (
              <>
                {active !== null && <line className="crosshair" x1={x(active)} x2={x(active)} y1={PAD.top} y2={base} />}
                <path className="line" d={line} />
                {values.map((v, i) => v !== null && (
                  <circle key={periods[i]!.key} className="dot" cx={x(i)} cy={y(v)} r={i === active ? 6 : 4} />
                ))}
              </>
            )}
          {labelled >= 0 && values[labelled] ? (
            <text className="value" x={x(labelled)} y={y(values[labelled]!) + (labelBelow ? 22 : -10)} textAnchor={anchor(labelled)}>
              {text(periods[labelled]!)}
            </text>
          ) : null}
        </svg>
        <div role="status">
          {current && (
            <div className="tooltip" style={x(active!) > width / 2 ? { right: width - x(active!) + 14 } : { left: x(active!) + 14 }}>
              <b>{measure === "rate" && !current.loads ? "No loads" : text(current)}</b>
              <span>{current.title}</span>
              {current.loads > 0 && <span>{current.loads} {current.loads === 1 ? "load" : "loads"}</span>}
            </div>
          )}
        </div>
      </div>
      <details>
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Period</th><th className="num">Loads</th><th className="num">{measure === "revenue" ? "Revenue" : "Rate"}</th></tr></thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.key}><td>{p.title}</td><td className="num">{p.loads}</td><td className="num">{text(p)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
