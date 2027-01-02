import { peopleRecord } from "@/server";
import { recordChangeSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (request: Request) => respond(async () => peopleRecord.change(await requirePerson(), await readBody(request, recordChangeSchema)));
