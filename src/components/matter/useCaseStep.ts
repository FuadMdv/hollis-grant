import { useRouter } from "next/navigation";
import type { CaseStepInput } from "@/server/requests";
import { send, useAction } from "../useAction";

/** Takes one step on a matter and shows the new state. `after` runs only when the step was saved. */
export function useCaseStep(matterId: string) {
  const router = useRouter();
  const { isBusy, problem, run } = useAction();
  const take = (step: CaseStepInput, after?: () => void) =>
    run(async () => {
      await send("POST", `/api/matters/${matterId}`, step);
      router.refresh();
      after?.();
    });
  return { isBusy, problem, take };
}
