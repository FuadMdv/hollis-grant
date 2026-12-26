import { cases } from "@/server";
import { caseStepSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { currentPerson } from "@/server/session";

export const POST = (request: Request, { params }: RouteContext<"/api/matters/[id]">) =>
  respond(async () => cases.change(await currentPerson(), (await params).id, await readBody(request, caseStepSchema)));
