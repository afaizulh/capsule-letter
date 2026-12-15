import type { Metadata } from "next";
import { DiaryForm } from "@/components/diary-form";
import { createDiaryEntry } from "@/lib/actions/diary";
import { wibToday } from "@/lib/datetime";

export const metadata: Metadata = {
  title: "New diary entry",
};

export default function NewDiaryEntryPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong">
          Diary
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          New diary entry
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Write a reflection or a quick curhat. Everything here stays private to
          you.
        </p>
      </header>

      <div className="card p-5 sm:p-7">
        <DiaryForm
          action={createDiaryEntry}
          defaultEntryDate={wibToday()}
          mode="create"
        />
      </div>
    </div>
  );
}
