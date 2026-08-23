"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/auth";
import { fallo, mensajeDeError, ok, type Resultado } from "@/lib/resultado";

/**
 * Avanza el trabajo por la máquina de estados. Las reglas duras (no salir sin
 * que el cliente haya pagado, no saltarse pasos) están en `avanzar_trabajo`.
 */
export async function avanzarTrabajo(
  requestId: string,
  nuevoEstado: "en_route" | "in_progress" | "completed",
  fotoUrl?: string | null
): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "technician") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("avanzar_trabajo", {
    p_request_id: requestId,
    p_nuevo: nuevoEstado,
    p_foto_url: fotoUrl ?? undefined,
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/mis-trabajos");
  return ok();
}
