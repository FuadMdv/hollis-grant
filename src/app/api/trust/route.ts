import { trust } from "@/server";
import { trustStepSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (request: Request) => respond(async () => trust.change(await requirePerson(), await readBody(request, trustStepSchema)));
