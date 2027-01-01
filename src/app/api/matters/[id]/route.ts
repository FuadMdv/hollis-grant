import { cases } from "@/server";
import { caseStepSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (request: Request, { params }: RouteContext<"/api/matters/[id]">) =>
  respond(async () => cases.change(await requirePerson(), (await params).id, await readBody(request, caseStepSchema)));
