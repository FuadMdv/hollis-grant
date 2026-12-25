import { createService } from "./service";
import { store } from "./store";

export const service = createService(store);
