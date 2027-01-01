import { service } from "@/server";
import { partiesSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const PUT = (request: Request, { params }: RouteContext<"/api/inquiries/[id]/parties">) =>
  respond(async () => {
    await requirePerson();
    return service.saveParties((await params).id, await readBody(request, partiesSchema));
  });
