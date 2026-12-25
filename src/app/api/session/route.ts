import { Refusal } from "@/server/refusal";
import { sessionSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { switchPerson } from "@/server/session";

export const POST = (request: Request) =>
  respond(async () => {
    const { personId } = await readBody(request, sessionSchema);
    if (!(await switchPerson(personId))) throw new Refusal(404, "There is no such person.");
  });
