import { service } from "@/server";
import { Refusal } from "@/server/refusal";
import { publicFormSchema } from "@/server/requests";
import { readBody, respond } from "@/server/respond";
import { knowStaff } from "@/server/session";
import { isTooOften } from "@/server/visit-limit";

/** For the form on the firm's website, and the only route open to the public. It answers with a reference number and nothing about the firm's record. */
export const POST = (request: Request) =>
  respond(async () => {
    if (isTooOften(request)) throw new Refusal(429, "That was a lot of requests. Please try again in ten minutes, or call us.");
    await knowStaff();
    return service.receiveForm(await readBody(request, publicFormSchema));
  });
