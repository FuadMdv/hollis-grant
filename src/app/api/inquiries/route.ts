import { service } from "@/server";
import { newInquirySchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { requirePerson } from "@/server/session";

export const POST = (request: Request) =>
  respond(async () => {
    await requirePerson();
    return service.takeInquiry(await readBody(request, newInquirySchema));
  });
