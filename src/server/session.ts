import { cookies } from "next/headers";
import { DEFAULT_PERSON, PEOPLE, SWITCHABLE } from "./people";

const COOKIE = "person";

/** A stand-in for sign-in: the cookie names one of three example people. Replace with real sign-in before real use. */
export async function currentPerson() {
  const id = (await cookies()).get(COOKIE)?.value ?? "";
  return PEOPLE.find((person) => person.id === (SWITCHABLE.includes(id) ? id : DEFAULT_PERSON))!;
}

export async function switchPerson(id: string) {
  if (!SWITCHABLE.includes(id)) return false;
  (await cookies()).set(COOKIE, id, { httpOnly: true, sameSite: "lax", path: "/" });
  return true;
}
