import { notFound } from "next/navigation";
import { LoadForm } from "@/components/load-form";
import { getDb } from "@/lib/db";
import { getLoad, getSuggestions } from "@/lib/loads";

export const dynamic = "force-dynamic";

export default async function EditLoad({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const load = /^\d+$/.test(id) ? getLoad(getDb(), Number(id)) : undefined;
  if (!load) notFound();
  const { id: loadId, createdAt: _createdAt, payoutCents, distance, ...rest } = load;
  return (
    <LoadForm
      id={loadId}
      suggestions={getSuggestions(getDb())}
      initial={{
        ...rest,
        distance: String(distance),
        payout: (payoutCents / 100).toFixed(2),
        rate: (payoutCents / 100 / distance).toFixed(2),
      }}
    />
  );
}
