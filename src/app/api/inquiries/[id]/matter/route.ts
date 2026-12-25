import { service } from "@/server";
import { respond } from "@/server/respond";
import { currentPerson } from "@/server/session";

export const POST = (_: Request, { params }: RouteContext<"/api/inquiries/[id]/matter">) =>
  respond(async () => service.openMatter(await currentPerson(), (await params).id));
