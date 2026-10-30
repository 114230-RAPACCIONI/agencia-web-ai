import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/automation/cron-auth";
import { scheduleFollowups } from "@/lib/automation/followups";
import { runBatch } from "@/lib/automation/run";
import { createAdminClient } from "@/lib/supabase/admin";

// Una tanda trabaja pocas campañas por vez; el tope evita que una búsqueda colgada agote la función.
export const maxDuration = 300;

const noStore = { "Cache-Control": "no-store" };

/** Cron del piloto automático. Solo prepara datos (leads, demos en borrador y seguimientos pendientes de aprobación): no publica ni envía nada. */
export async function GET(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401, headers: noStore });
  }
  try {
    const db = createAdminClient();
    const result = await runBatch(db);
    // Con la automatización pausada no se prepara nada, tampoco seguimientos.
    const followups = result.status === "done" ? await scheduleFollowups(db) : null;
    console.log(JSON.stringify({ event: "automation.batch", status: result.status, runs: result.runs.length, error: result.error, followups }));
    return NextResponse.json(
      { status: result.status, runs: result.runs, followups },
      { status: result.status === "error" ? 500 : 200, headers: noStore },
    );
  } catch (e) {
    console.error(JSON.stringify({ event: "automation.batch.crash", error: e instanceof Error ? e.message : "desconocido" }));
    return NextResponse.json({ error: "Falló la tanda." }, { status: 500, headers: noStore });
  }
}
