import { shiftDate } from "@/lib/datetime";
import type { DiaryKind, DiaryMood, DiaryVisibility } from "@/lib/types";

export const DIARY_MOODS: {
  value: DiaryMood;
  label: string;
  dot: string;
  chip: string;
}[] = [
  {
    value: "great",
    label: "Great",
    dot: "bg-green-500",
    chip: "border-green-200 bg-green-50 text-green-700",
  },
  {
    value: "good",
    label: "Good",
    dot: "bg-emerald-500",
    chip: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  {
    value: "okay",
    label: "Okay",
    dot: "bg-amber-500",
    chip: "border-amber-200 bg-amber-50 text-amber-700",
  },
  {
    value: "low",
    label: "Low",
    dot: "bg-orange-500",
    chip: "border-orange-200 bg-orange-50 text-orange-700",
  },
  {
    value: "awful",
    label: "Awful",
    dot: "bg-red-500",
    chip: "border-red-200 bg-red-50 text-red-700",
  },
];

export const DIARY_KINDS: {
  value: DiaryKind;
  label: string;
  description: string;
}[] = [
  {
    value: "diary",
    label: "Diary",
    description: "A longer reflection about your day.",
  },
  {
    value: "curhat",
    label: "Curhat",
    description: "A quick, private place to let feelings out.",
  },
];

export function moodMeta(value: string | null | undefined) {
  return DIARY_MOODS.find((mood) => mood.value === value) ?? null;
}

/**
 * Counts consecutive days with an entry, allowing today to be still blank so a
 * streak stays alive until the day ends.
 */
export function computeStreak(entryDates: Iterable<string>, today: string) {
  const dates = new Set(entryDates);
  let cursor = dates.has(today) ? today : shiftDate(today, -1);
  let streak = 0;

  while (dates.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }

  return streak;
}

export function diaryKindLabel(kind: DiaryKind): string {
  return kind === "curhat" ? "Curhat" : "Diary";
}

export const CURHAT_VISIBILITY: {
  value: DiaryVisibility;
  label: string;
  description: string;
}[] = [
  {
    value: "private",
    label: "Private",
    description: "Only you can read it.",
  },
  {
    value: "anonymous",
    label: "Public, anonymous",
    description: "Appears on the curhat wall without your name.",
  },
  {
    value: "named",
    label: "Public, with name",
    description: "Appears on the curhat wall with your name.",
  },
];

export function visibilityLabel(
  isPublic: boolean,
  isAnonymous: boolean,
): string {
  if (!isPublic) return "Private";
  return isAnonymous ? "Public - anonymous" : "Public - with name";
}
