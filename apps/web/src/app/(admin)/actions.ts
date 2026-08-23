"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { obtenerSesion } from "@/lib/auth";
import { fallo, mensajeDeError, ok, type Resultado } from "@/lib/resultado";

async function exigeAdmin() {
  const sesion = await obtenerSesion();
  return sesion?.role === "admin" ? sesion : null;
}

/** Aprueba o rechaza a un técnico. La comprobación de rol se repite en la BD. */
export async function revisarTecnico(
  technicianId: string,
  aprobar: boolean,
  motivo?: string
): Promise<Resultado> {
  if (!(await exigeAdmin())) return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("revisar_tecnico", {
    p_technician_id: technicianId,
    p_aprobar: aprobar,
    p_motivo: motivo,
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/verificar");
  return ok();
}

export async function marcarLiquidacionPagada(
  payoutId: string,
  referencia: string
): Promise<Resultado> {
  if (!(await exigeAdmin())) return fallo("No autorizado.");
  if (!referencia.trim()) return fallo("Anota la referencia de la transferencia.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("marcar_liquidacion_pagada", {
    p_payout_id: payoutId,
    p_referencia: referencia.trim(),
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/panel/liquidaciones");
  return ok();
}

/**
 * Genera las liquidaciones a mano. El cron lo hace los lunes, pero el admin
 * necesita poder cerrarlas cuando quiera (feriados, pruebas, cierre de mes).
 */
export async function generarLiquidaciones(): Promise<Resultado<number>> {
  if (!(await exigeAdmin())) return fallo("No autorizado.");

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("generar_liquidaciones");
  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/panel/liquidaciones");
  return ok(Number(data ?? 0));
}

/** Genera una URL firmada temporal para ver un documento de verificación. */
export async function urlDocumento(ruta: string): Promise<Resultado<string>> {
  if (!(await exigeAdmin())) return fallo("No autorizado.");

  const admin = createAdminClient();
  const { data, error } = await admin.storage.from("verificacion").createSignedUrl(ruta, 300);
  if (error || !data) return fallo("No pudimos abrir el documento.");

  return ok(data.signedUrl);
}
