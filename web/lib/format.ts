import { TZ } from "@/lib/constants";

export function formatDateTime(value: string | Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: TZ,
  }).format(new Date(value));
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: TZ,
  }).format(new Date(value));
}

export function isUnlocked(unlockDate: string | Date): boolean {
  return new Date() >= new Date(unlockDate);
}

export function withinDays(createdAt: string | Date, days: number): boolean {
  const deadline = new Date(createdAt).getTime() + days * 24 * 60 * 60 * 1000;
  return Date.now() < deadline;
}
