import type { Party } from "./types";

const PARTY_NOTE = { prospect: "Asks for help", adverse: "Other side", related: "Connected", witness: "Witness" };
export const partyNote = (role: Party["role"]) => PARTY_NOTE[role];
