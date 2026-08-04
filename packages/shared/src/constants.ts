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
export const OFFER_TTL_SECONDS = 120;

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

/** Calcula la comisión y el monto que le corresponde al técnico. */
export function splitAmount(agreedPrice: number) {
  const platformFee = Math.round(agreedPrice * PLATFORM_FEE_RATE * 100) / 100;
  return {
    amountTotal: agreedPrice,
    platformFee,
    technicianAmount: Math.round((agreedPrice - platformFee) * 100) / 100,
  };
}
