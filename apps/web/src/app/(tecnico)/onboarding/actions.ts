"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/auth";
import { fallo, mensajeDeError, ok, type Resultado } from "@/lib/resultado";

export type PerfilTecnico = {
  bio: string;
  experiencia: number;
  dni: string;
  telefonoPago: string;
  lat: number;
  lng: number;
  radio: number;
  rubros: string[];
};

/**
 * Completa la ficha del técnico. La validación fuerte (DNI, rubros, zona) está
 * en `guardar_perfil_tecnico`; el técnico queda en `pending_review` hasta que un
 * administrador lo apruebe — ver [[ADR-002-Validacion-manual]].
 */
export async function guardarPerfil(datos: PerfilTecnico): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "technician") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_perfil_tecnico", {
    p_bio: datos.bio,
    p_experiencia: datos.experiencia,
    p_dni: datos.dni,
    p_payout_phone: datos.telefonoPago,
    p_lat: datos.lat,
    p_lng: datos.lng,
    p_radio: datos.radio,
    p_trade_ids: datos.rubros,
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/", "layout");
  return ok();
}

/** Interruptor de disponibilidad: un técnico ocupado deja de recibir ofertas. */
export async function cambiarDisponibilidad(disponible: boolean): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "technician") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_disponibilidad", { p_disponible: disponible });
  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/ofertas");
  revalidatePath("/cuenta");
  return ok();
}
