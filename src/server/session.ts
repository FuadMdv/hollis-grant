import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { companyDatabase } from "@/company/database";
import { signedInStaff } from "@/company/session";
import { loadStaff } from "@/company/tables";
import type { Person } from "@/lib/types";
import { DEFAULT_PERSON, PEOPLE, SWITCHABLE } from "./people";
import { Refusal } from "./refusal";

/*
 * A firm with its own database signs in with an email and a password. The public demo has no accounts: there a cookie
 * names one of three example people, so that a visitor can try every role.
 */
const DEMO_COOKIE = "person";

export const isDemo = () => companyDatabase() === null;

/** Null when nobody is signed in. */
async function signedInPerson(): Promise<Person | null> {
  const db = companyDatabase();
  if (db) {
    const staff = await signedInStaff();
    if (!staff) return null;
    await loadStaff(db);
    return PEOPLE.find((person) => person.id === staff.id) ?? null;
  }
  const id = (await cookies()).get(DEMO_COOKIE)?.value ?? "";
  return PEOPLE.find((person) => person.id === (SWITCHABLE.includes(id) ? id : DEFAULT_PERSON))!;
}

/** For pages. Every page calls it: a layout alone does not protect the pages under it. */
export async function currentPerson(): Promise<Person> {
  return (await signedInPerson()) ?? redirect("/sign-in");
}

/** For API routes. */
export async function requirePerson(): Promise<Person> {
  const person = await signedInPerson();
  if (!person) throw new Refusal(401, "Sign in first.");
  return person;
}

/** For the form on the website, where nobody is signed in: it still needs the attorney who answers for the area. */
export async function knowStaff() {
  const db = companyDatabase();
  if (db) await loadStaff(db);
}

/** Only in the demo. */
export async function switchPerson(id: string) {
  if (!isDemo() || !SWITCHABLE.includes(id)) return false;
  (await cookies()).set(DEMO_COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  return true;
}
