import { service } from "@/server";
import { respond } from "@/server/respond";
import { currentPerson } from "@/server/session";

export const POST = (_: Request, { params }: RouteContext<"/api/inquiries/[id]/check">) =>
  respond(async () => service.runCheck(await currentPerson(), (await params).id));
