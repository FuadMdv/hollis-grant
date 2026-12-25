import { service } from "@/server";
import { newInquirySchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";

export const POST = (request: Request) =>
  respond(async () => service.takeInquiry(await readBody(request, newInquirySchema)));
