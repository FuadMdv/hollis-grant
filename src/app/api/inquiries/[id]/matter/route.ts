import { service } from "@/server";
import { respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (_: Request, { params }: RouteContext<"/api/inquiries/[id]/matter">) =>
  respond(async () => service.openMatter(await requirePerson(), (await params).id));
