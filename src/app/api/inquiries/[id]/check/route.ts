import { service } from "@/server";
import { respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (_: Request, { params }: RouteContext<"/api/inquiries/[id]/check">) =>
  respond(async () => service.runCheck(await requirePerson(), (await params).id));
