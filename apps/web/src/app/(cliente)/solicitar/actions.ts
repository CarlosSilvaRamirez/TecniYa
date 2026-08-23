"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/auth";
import { fallo, mensajeDeError, ok, type Resultado } from "@/lib/resultado";

export type DatosSolicitud = {
  tradeId: string;
  descripcion: string;
  direccion: string;
  urgencia: string;
  lat: number;
  lng: number;
};

/**
 * Alta de solicitud. Toda la lógica (validación, alta y primera ronda de
 * matching) vive en la función `crear_solicitud` de Postgres, así que aquí
 * solo comprobamos la sesión y traducimos el error.
 */
export async function crearSolicitud(datos: DatosSolicitud): Promise<Resultado<string>> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "client") {
    return fallo("Inicia sesión como cliente para pedir un servicio.");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("crear_solicitud", {
    p_trade_id: datos.tradeId,
    p_description: datos.descripcion,
    p_address: datos.direccion,
    p_lat: datos.lat,
    p_lng: datos.lng,
    p_urgency: datos.urgencia,
  });

  if (error || !data) return fallo(mensajeDeError(error));

  revalidatePath("/mis-servicios");
  return ok(data as string);
}
