import { z } from "zod";
import { Refusal } from "./refusal";

/** Runs a route and turns refusals and bad input into answers a person can read. */
export async function respond(action: () => Promise<unknown>) {
  try {
    return Response.json((await action()) ?? { ok: true });
  } catch (error) {
    if (error instanceof Refusal) return Response.json({ message: error.message }, { status: error.status });
    if (error instanceof z.ZodError) return Response.json({ message: error.issues[0].message }, { status: 422 });
    console.error(error);
    return Response.json({ message: "Something went wrong. Nothing was saved." }, { status: 500 });
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body = await request.json().catch(() => {
    throw new Refusal(400, "The request could not be read.");
  });
  return schema.parse(body);
}
