import { TZ } from "@/lib/constants";

export function dateToWibIso(date: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;

  const value = new Date(`${date}T00:00:00+07:00`);
  if (Number.isNaN(value.getTime())) return null;

  const roundTrip = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(value);

  return roundTrip === date ? value.toISOString() : null;
}

export function isoToDateInput(iso: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}
