import { service } from "@/server";
import { decisionSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { currentPerson } from "@/server/session";

export const POST = (request: Request, { params }: RouteContext<"/api/inquiries/[id]/decision">) =>
  respond(async () => service.decide(await currentPerson(), (await params).id, await readBody(request, decisionSchema)));
