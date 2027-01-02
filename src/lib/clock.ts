import { hasRealClock, wallTime } from "@/company/clock";

/** The example data belongs to one fixed day, so the screens of the demo never go stale. */
export const NOW = "2026-12-18T10:30:00";
export const TODAY = NOW.slice(0, 10);

/** Chicago time. */
export const TIME_ZONE = "America/Chicago";
export const now = () => (hasRealClock() ? wallTime(TIME_ZONE) : NOW);
export const today = () => now().slice(0, 10);

const DAY = 86_400_000;
const atNoon = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00Z`);

export function addDays(date: string, days: number) {
  return new Date(atNoon(date).getTime() + days * DAY).toISOString().slice(0, 10);
}

export function addYears(date: string, years: number) {
  const next = atNoon(date);
  const month = next.getUTCMonth();
  next.setUTCFullYear(next.getUTCFullYear() + years);
  // February 29 plus one year would roll over to March 1. The earlier day is the safer deadline.
  if (next.getUTCMonth() !== month) next.setUTCDate(0);
  return next.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string) {
  return Math.round((atNoon(to).getTime() - atNoon(from).getTime()) / DAY);
}

export function formatDate(date: string) {
  return atNoon(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "2026-11-20" as Americans write it: "11/20/2026". */
export function toUsDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${month}/${day}/${year}`;
}

/** Reads "11/20/2026" or "1/5/2026". Returns null for anything that is not a real day. */
export function fromUsDate(text: string) {
  const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!parts) return null;
  const date = `${parts[3]}-${parts[1].padStart(2, "0")}-${parts[2].padStart(2, "0")}`;
  const parsed = new Date(`${date}T12:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date) ? date : null;
}

export function formatDay(date: string) {
  return atNoon(date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
}

/** "Dec 16", for a day without a time. */
export const shortDay = (date: string) => atNoon(date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

/** "8:42 AM" today, "Dec 16" on any other day of this year. */
export function formatMoment(moment: string) {
  if (moment.slice(0, 10) !== today()) return shortDay(moment);
  const [hours, minutes] = moment.slice(11, 16).split(":");
  return `${Number(hours) % 12 || 12}:${minutes} ${Number(hours) < 12 ? "AM" : "PM"}`;
}

export const minutesBetween = (from: string, to: string) => Math.round((Date.parse(`${to}Z`) - Date.parse(`${from}Z`)) / 60_000);

/** "45 min", "4 h" or "2 days". Only full hours and days count. */
export function formatSpan(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day" : `${days} days`;
}
