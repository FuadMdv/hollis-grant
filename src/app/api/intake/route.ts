import { service } from "@/server";
import { publicFormSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";

/** For the form on the firm's website, and the only route open to the public. It answers with a reference number and nothing about the firm's record. */
export const POST = (request: Request) =>
  respond(async () => service.receiveForm(await readBody(request, publicFormSchema)));
