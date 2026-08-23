/**
 * Constantes de negocio compartidas entre la app web y las Edge Functions.
 * Deben mantenerse alineadas con lo documentado en la bóveda (docs/).
 */

/** Comisión de la plataforma sobre el precio acordado. */
export const PLATFORM_FEE_RATE = 0.15;

/** Radio inicial de búsqueda de técnicos, en metros. */
export const INITIAL_SEARCH_RADIUS_METERS = 5000;

/** Incremento del radio en cada ronda de matching sin respuesta, en metros. */
export const RADIUS_INCREMENT_METERS = 5000;

/** Radio máximo antes de dar la solicitud por expirada, en metros. */
export const MAX_SEARCH_RADIUS_METERS = 20000;

/** Tiempo que tiene un técnico para responder una oferta, en segundos. */
export const OFFER_TTL_SECONDS = 300;

/** Técnicos como máximo a los que se ofrece una solicitud en cada ronda. */
export const MAX_TECNICOS_POR_RONDA = 12;

/** Tope de precio que un técnico puede proponer, en soles. */
export const PRECIO_MAXIMO = 5000;

/** Horas tras finalizar el trabajo antes de la auto-confirmación del cliente. */
export const AUTO_CONFIRM_HOURS = 24;

/** Trabajos confirmados necesarios para dejar de ser técnico "nuevo". */
export const NEW_TECHNICIAN_JOB_THRESHOLD = 5;

/** Etiquetas en español para los estados de una solicitud. */
export const REQUEST_STATUS_LABELS = {
  draft: "Borrador",
  submitted: "Enviada",
  matching: "Buscando técnico",
  accepted: "Técnico asignado",
  en_route: "Técnico en camino",
  in_progress: "En ejecución",
  completed: "Trabajo terminado",
  confirmed: "Confirmado",
  paid_out: "Liquidado",
  expired: "Expirada",
  cancelled: "Cancelada",
  disputed: "En disputa",
  refunded: "Reembolsada",
  resolved: "Resuelta",
} as const;

/** Etiquetas en español para el estado de verificación de un técnico. */
export const TECH_STATUS_LABELS = {
  pending_review: "En revisión",
  approved: "Aprobado",
  rejected: "Rechazado",
  suspended: "Suspendido",
} as const;

/** Urgencias que puede declarar el cliente al pedir el servicio. */
export const URGENCIAS = [
  { valor: "urgente", etiqueta: "Es urgente", detalle: "Lo necesito hoy mismo", icono: "🔥" },
  { valor: "normal", etiqueta: "Cuanto antes", detalle: "En uno o dos días", icono: "⏱️" },
  { valor: "flexible", etiqueta: "Sin apuro", detalle: "Puedo coordinar fecha", icono: "🗓️" },
] as const;

/**
 * Copys del centro de notificaciones. La clave es `notifications.type`, tal como
 * la escribe la función `notificar()` de la migración 00003.
 */
export const NOTIFICACION_COPYS: Record<string, { icono: string; titulo: string }> = {
  oferta_recibida: { icono: "📡", titulo: "Nueva solicitud cerca de ti" },
  oferta_aceptada: { icono: "🤝", titulo: "Un técnico aceptó tu solicitud" },
  pago_recibido: { icono: "💳", titulo: "Pago confirmado" },
  tecnico_en_camino: { icono: "🚗", titulo: "Tu técnico va en camino" },
  tecnico_llego: { icono: "🛠️", titulo: "Tu técnico llegó" },
  trabajo_terminado: { icono: "✅", titulo: "El trabajo está terminado" },
  trabajo_confirmado: { icono: "🌟", titulo: "El cliente confirmó el trabajo" },
  auto_confirmado: { icono: "⏳", titulo: "Confirmamos el servicio automáticamente" },
  solicitud_expirada: { icono: "😔", titulo: "No encontramos técnico disponible" },
  solicitud_cancelada: { icono: "🚫", titulo: "El cliente canceló la solicitud" },
  tecnico_aprobado: { icono: "🎉", titulo: "¡Tu cuenta fue aprobada!" },
  tecnico_rechazado: { icono: "⚠️", titulo: "Tu verificación no fue aprobada" },
  liquidacion_generada: { icono: "🧾", titulo: "Tienes una liquidación lista" },
  liquidacion_pagada: { icono: "💰", titulo: "Te transferimos tu liquidación" },
};

/** Estados en los que la solicitud sigue "viva" para el cliente. */
export const ESTADOS_ACTIVOS = [
  "submitted",
  "matching",
  "accepted",
  "en_route",
  "in_progress",
  "completed",
] as const;

/** Calcula la comisión y el monto que le corresponde al técnico. */
export function splitAmount(agreedPrice: number) {
  const platformFee = Math.round(agreedPrice * PLATFORM_FEE_RATE * 100) / 100;
  return {
    amountTotal: agreedPrice,
    platformFee,
    technicianAmount: Math.round((agreedPrice - platformFee) * 100) / 100,
  };
}
