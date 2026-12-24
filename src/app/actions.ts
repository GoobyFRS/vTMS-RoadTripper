"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { parseLoad, type FieldErrors } from "@/lib/load-input";
import { createLoad, deleteLoad, updateLoad } from "@/lib/loads";

export type SaveResult = { errors?: FieldErrors; message?: string };

export async function saveLoad(id: number | null, form: FormData): Promise<SaveResult> {
  const result = parseLoad(Object.fromEntries(form));
  if (!result.ok) return { errors: result.errors, message: "Fix the marked fields, then save again." };

  if (id === null) createLoad(getDb(), result.load);
  else if (!updateLoad(getDb(), id, result.load)) return { message: "This load was already deleted." };

  revalidatePath("/");
  redirect("/");
}

export async function removeLoad(id: number): Promise<void> {
  deleteLoad(getDb(), id);
  revalidatePath("/");
  redirect("/");
}
