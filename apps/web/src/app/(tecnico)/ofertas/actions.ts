"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/auth";
import { fallo, mensajeDeError, ok, type Resultado } from "@/lib/resultado";

/**
 * Acepta una oferta proponiendo precio. La función `aceptar_oferta` bloquea la
 * solicitud, así que si dos técnicos pulsan a la vez solo uno gana y el otro
 * recibe un mensaje claro en vez de un trabajo fantasma.
 */
export async function aceptarOferta(offerId: string, precio: number): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "technician") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("aceptar_oferta", {
    p_offer_id: offerId,
    p_price: precio,
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/ofertas");
  revalidatePath("/mis-trabajos");
  return ok();
}

export async function rechazarOferta(offerId: string): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "technician") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("rechazar_oferta", { p_offer_id: offerId });
  if (error) return fallo(mensajeDeError(error));

  revalidatePath("/ofertas");
  return ok();
}
