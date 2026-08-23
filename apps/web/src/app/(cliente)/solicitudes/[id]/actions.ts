"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/auth";
import { crearPreferencia, mercadoPagoConfigurado } from "@/lib/mercadopago";
import { fallo, mensajeDeError, ok, type Resultado } from "@/lib/resultado";

/**
 * Genera el enlace de Checkout Pro para una solicitud ya aceptada.
 * Devuelve la URL en vez de redirigir: así el cliente puede mostrar el error
 * sin salir de la pantalla si Mercado Pago está caído.
 */
export async function iniciarPago(requestId: string): Promise<Resultado<string>> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "client") return fallo("No autorizado.");

  const supabase = await createClient();

  const { data: solicitud, error } = await supabase
    .from("service_requests")
    .select("id, status, client_id, trades (name), jobs (id, agreed_price)")
    .eq("id", requestId)
    .single();

  if (error || !solicitud) return fallo("No encontramos la solicitud.");
  if (solicitud.client_id !== sesion.userId) return fallo("Esta solicitud no es tuya.");
  if (solicitud.status !== "accepted") {
    return fallo("El pago solo se habilita cuando un técnico acepta tu solicitud.");
  }

  const trabajo = Array.isArray(solicitud.jobs) ? solicitud.jobs[0] : solicitud.jobs;
  if (!trabajo) return fallo("Todavía no hay un trabajo asignado.");

  if (!mercadoPagoConfigurado) {
    return fallo("Los pagos aún no están habilitados en este entorno.");
  }

  try {
    const { url, preferenceId } = await crearPreferencia({
      requestId,
      titulo: `Yasta · ${solicitud.trades?.name ?? "Servicio técnico"}`,
      monto: Number(trabajo.agreed_price),
      emailCliente: sesion.email,
    });

    await supabase
      .from("payments")
      .update({ mp_preference_id: preferenceId })
      .eq("job_id", trabajo.id);

    return ok(url);
  } catch (e) {
    console.error("[pago] no se pudo crear la preferencia:", e);
    return fallo("No pudimos abrir la pasarela de pago. Inténtalo en un momento.");
  }
}

/** Confirma la conformidad y califica al técnico en una sola operación. */
export async function confirmarServicio(
  requestId: string,
  puntaje: number,
  comentario: string
): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "client") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("confirmar_trabajo", {
    p_request_id: requestId,
    p_score: puntaje,
    p_comment: comentario || undefined,
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath(`/solicitudes/${requestId}`);
  revalidatePath("/mis-servicios");
  return ok();
}

export async function cancelarServicio(requestId: string, motivo: string): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion || sesion.role !== "client") return fallo("No autorizado.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("cancelar_solicitud", {
    p_request_id: requestId,
    p_motivo: motivo || undefined,
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath(`/solicitudes/${requestId}`);
  revalidatePath("/mis-servicios");
  return ok();
}

/** Abre una disputa cuando el trabajo ya está pagado y algo salió mal. */
export async function abrirDisputa(
  requestId: string,
  tipo: string,
  descripcion: string
): Promise<Resultado> {
  const sesion = await obtenerSesion();
  if (!sesion) return fallo("No autorizado.");
  if (descripcion.trim().length < 15) {
    return fallo("Cuéntanos con un poco más de detalle qué ocurrió.");
  }

  const supabase = await createClient();

  const { data: trabajo } = await supabase
    .from("jobs")
    .select("id")
    .eq("request_id", requestId)
    .maybeSingle();

  if (!trabajo) return fallo("No hay un trabajo asociado a esta solicitud.");

  const { error } = await supabase.from("disputes").insert({
    job_id: trabajo.id,
    initiator_id: sesion.userId,
    dispute_type: tipo,
    description: descripcion.trim(),
  });

  if (error) return fallo(mensajeDeError(error));

  revalidatePath(`/solicitudes/${requestId}`);
  return ok();
}
