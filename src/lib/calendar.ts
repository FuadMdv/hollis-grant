import { addDays } from "./clock";

/** The Monday of the week a day belongs to. */
export function mondayOf(day: string) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay();
  return addDays(day, weekday === 0 ? -6 : 1 - weekday);
}

/** Working weeks from this one on, each with its five days. */
export const workingWeeks = (today: string, count: number) =>
  Array.from({ length: count }, (_, week) => Array.from({ length: 5 }, (_, day) => addDays(mondayOf(today), week * 7 + day)));
