import { createCases } from "./cases";
import { createService } from "./service";
import { store } from "./store";

export const service = createService(store);
export const cases = createCases(store);
