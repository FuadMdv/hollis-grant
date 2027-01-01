import { service } from "@/server";
import { publicFormSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { knowStaff } from "@/server/session";

/** For the form on the firm's website, and the only route open to the public. It answers with a reference number and nothing about the firm's record. */
export const POST = (request: Request) =>
  respond(async () => {
    await knowStaff();
    return service.receiveForm(await readBody(request, publicFormSchema));
  });
