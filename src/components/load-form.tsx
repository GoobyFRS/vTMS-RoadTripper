"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { removeLoad, saveLoad, type SaveResult } from "@/app/actions";
import { GAMES, type Game } from "@/lib/games";
import { parseNumber, type LoadFields } from "@/lib/load-input";
import type { Suggestions } from "@/lib/loads";

type Props = { id: number | null; initial: LoadFields; suggestions: Suggestions };

export function LoadForm({ id, initial, suggestions }: Props) {
  const [values, setValues] = useState(initial);
  // Whichever of rate/payout was typed last stays fixed; the other follows.
  const [basis, setBasis] = useState<"rate" | "payout">("payout");
  const [result, setResult] = useState<SaveResult>({});
  const [pending, startTransition] = useTransition();

  const game = values.game as Game;
  const g = GAMES[game];
  const lists = suggestions[game];

  function change(name: keyof LoadFields, value: string) {
    const next = { ...values, [name]: value } as LoadFields;
    if (name === "distance" || name === "rate" || name === "payout") {
      const by = name === "distance" ? basis : name;
      const distance = parseNumber(next.distance);
      const source = parseNumber(next[by]);
      const other = by === "rate" ? "payout" : "rate";
      if (distance && source !== null) {
        next[other] = (by === "rate" ? source * distance : source / distance).toFixed(2);
      } else if (name !== "distance") {
        next[other] = "";
      }
      setBasis(by);
    }
    setValues(next);
    if (result.errors) {
      const errors = { ...result.errors };
      delete errors[name];
      if (name === "rate" || name === "payout") {
        delete errors.rate;
        delete errors.payout;
      }
      setResult(Object.keys(errors).length ? { ...result, errors } : {});
    }
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    startTransition(async () => {
      setResult((await saveLoad(id, form)) ?? {});
    });
  }

  function remove() {
    if (id === null || !confirm("Delete this load? This can't be undone.")) return;
    startTransition(() => removeLoad(id));
  }

  const field = (name: keyof LoadFields, label: string, opts: { list?: string; type?: string; numeric?: boolean } = {}) => {
    const error = result.errors?.[name];
    return (
      <div className="field">
        <label htmlFor={name}>{label}</label>
        <input
          id={name}
          name={name}
          type={opts.type ?? "text"}
          inputMode={opts.numeric ? "decimal" : undefined}
          list={opts.list}
          autoComplete="off"
          value={values[name]}
          onChange={(e) => change(name, e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : undefined}
        />
        {error && <p className="error" id={`${name}-error`}>{error}</p>}
      </div>
    );
  };

  const options = (listId: string, items: string[]) => (
    <datalist id={listId}>{items.map((v) => <option key={v} value={v} />)}</datalist>
  );

  return (
    <form onSubmit={submit} noValidate>
      <h1>{id === null ? "Log a load" : "Edit load"}</h1>

      <div className="sign" data-game={game} aria-hidden="true">
        <div><b>{values.origin || "Start"}</b><span>{values.originCompany || "Company"}</span></div>
        <svg viewBox="0 0 48 32" width="48" height="32"><path d="M0 12h28V2l20 14-20 14V20H0z" fill="currentColor" /></svg>
        <div><b>{values.destination || "Destination"}</b><span>{values.destinationCompany || "Company"}</span></div>
        <strong>{values.distance || "0"}<small> {g.unit}</small></strong>
      </div>

      <fieldset className="games">
        <legend>Game</legend>
        {(Object.keys(GAMES) as Game[]).map((key) => (
          <label key={key}>
            <input type="radio" name="game" value={key} checked={game === key} onChange={() => change("game", key)} />
            {GAMES[key].name}
          </label>
        ))}
      </fieldset>

      <div className="grid">
        {field("origin", "Start location", { list: "cities" })}
        {field("originCompany", "Start company", { list: "companies" })}
        {field("destination", "Destination location", { list: "cities" })}
        {field("destinationCompany", "Destination company", { list: "companies" })}
        {field("cargo", "Load type", { list: "cargo-list" })}
        {field("distance", `Distance (${g.unitPlural})`, { numeric: true })}
        {field("rate", `Rate per ${g.unitName}, CPM (${g.symbol})`, { numeric: true })}
        {field("payout", `Payout (${g.symbol})`, { numeric: true })}
        {field("driver", "Driver", { list: "drivers" })}
        {field("date", "Delivery date", { type: "date" })}
      </div>
      <p className="hint">Enter a rate or a payout. The other fills in from distance.</p>

      {options("cities", lists.cities)}
      {options("companies", lists.companies)}
      {options("cargo-list", lists.cargo)}
      {options("drivers", suggestions.drivers)}

      <p className="error" role="alert">{result.message}</p>
      <div className="actions">
        <button className="button" disabled={pending}>Save load</button>
        <Link href="/" className="quiet">Cancel</Link>
        {id !== null && (
          <button type="button" className="danger" onClick={remove} disabled={pending}>Delete load</button>
        )}
      </div>
    </form>
  );
}
