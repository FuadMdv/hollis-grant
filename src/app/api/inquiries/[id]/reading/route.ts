import { service } from "@/server";
import { respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (_: Request, { params }: RouteContext<"/api/inquiries/[id]/reading">) =>
  respond(async () => {
    await requirePerson();
    return service.proposeParties((await params).id);
  });
