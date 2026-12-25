import { LoadForm } from "@/components/load-form";
import { today } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { getSuggestions } from "@/lib/loads";

export const dynamic = "force-dynamic";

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
