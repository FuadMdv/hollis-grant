import { service } from "@/server";
import { respond } from "@/server/respond";

export const POST = (_: Request, { params }: RouteContext<"/api/inquiries/[id]/reading">) =>
  respond(async () => service.proposeParties((await params).id));
