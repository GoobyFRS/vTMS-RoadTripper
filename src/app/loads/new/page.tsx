import { LoadForm } from "@/components/load-form";
import { getDb } from "@/lib/db";
import { getSuggestions } from "@/lib/loads";

export const dynamic = "force-dynamic";

function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function NewLoad() {
  const suggestions = getSuggestions(getDb());
  return (
    <LoadForm
      id={null}
      suggestions={suggestions}
      initial={{
        game: suggestions.last?.game ?? "ats",
        driver: suggestions.last?.driver ?? "",
        date: today(),
        origin: "", originCompany: "", destination: "", destinationCompany: "",
        cargo: "", distance: "", rate: "", payout: "",
      }}
    />
  );
}
