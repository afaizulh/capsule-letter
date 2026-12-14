import { createClient } from "@/lib/supabase/server";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Replace every forbidden word with asterisks (case-insensitive). */
export async function applyForbiddenWords(input: string): Promise<string> {
  const supabase = await createClient();
  const { data } = await supabase.from("forbidden_words").select("word");

  const words = (data ?? [])
    .map((row: { word: string }) => String(row.word).trim())
    .filter(Boolean);

  let output = input;

  for (const word of words) {
    const pattern = new RegExp(escapeRegExp(word), "giu");
    output = output.replace(pattern, "*".repeat([...word].length));
  }

  return output;
}
