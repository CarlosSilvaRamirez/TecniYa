import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Tareas programadas de Yasta. Las dispara Vercel Cron (ver `vercel.json`) o
 * cualquier programador externo con la cabecera `Authorization: Bearer <CRON_SECRET>`.
 *
 * Cada tarea es una función de la migración 00003 y devuelve cuántas filas tocó,
 * así el log del cron sirve de auditoría.
 */
const TAREAS = {
  "expirar-ofertas": "expirar_ofertas_vencidas",
  "auto-confirmar": "auto_confirmar_trabajos",
  liquidaciones: "generar_liquidaciones",
} as const;

type Tarea = keyof typeof TAREAS;

function autorizado(request: NextRequest): boolean {
  const secreto = process.env.CRON_SECRET;
  if (!secreto) return false;

  const cabecera = request.headers.get("authorization");
  // Vercel Cron manda `Bearer <CRON_SECRET>`.
  return cabecera === `Bearer ${secreto}`;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ tarea: string }> }) {
  if (!autorizado(request)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const { tarea } = await params;
  const funcion = TAREAS[tarea as Tarea];
  if (!funcion) {
    return NextResponse.json({ error: "Tarea desconocida" }, { status: 404 });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc(funcion);
    if (error) throw error;

    return NextResponse.json({ tarea, procesadas: data ?? 0 });
  } catch (error) {
    console.error(`[cron:${tarea}]`, error);
    return NextResponse.json({ error: "Fallo al ejecutar la tarea" }, { status: 500 });
  }
}
