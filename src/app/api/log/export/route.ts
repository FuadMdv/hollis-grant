import { today } from "@/lib/clock";
import { service } from "@/server";
import { Refusal } from "@/server/refusal";
import { requirePerson } from "@/server/session";

export async function GET() {
  try {
    const csv = await service.exportLog(await requirePerson());
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="conflict-log-${today()}.csv"`,
      },
    });
  } catch (error) {
    if (error instanceof Refusal) return Response.json({ message: error.message }, { status: error.status });
    throw error;
  }
}
