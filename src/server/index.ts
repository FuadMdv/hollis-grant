import { createCases } from "./cases";
import { createPeopleRecord } from "./people-record";
import { createService } from "./service";
import { store } from "./store";
import { createTrust } from "./trust";

export const service = createService(store);
export const cases = createCases(store);
export const trust = createTrust(store);
export const peopleRecord = createPeopleRecord(store);
