import type { RequestStatus, TechStatus } from "@yasta/shared";

/**
 * Traducción de los estados del dominio a lo que ve el usuario.
 * Un único sitio para el copy: si cambia el nombre de un estado en la máquina
 * de estados ([[Maquina-estados]]), se cambia aquí y no en cada pantalla.
 */

type Presentacion = {
  etiqueta: string;
  pildora: string;
  icono: string;
};

const PRESENTACION: Record<RequestStatus, Presentacion> = {
  draft:       { etiqueta: "Borrador",           pildora: "pildora-neutra",   icono: "📝" },
  submitted:   { etiqueta: "Buscando técnico",   pildora: "pildora-espera",   icono: "📡" },
  matching:    { etiqueta: "Buscando técnico",   pildora: "pildora-espera",   icono: "📡" },
  accepted:    { etiqueta: "Esperando tu pago",  pildora: "pildora-espera",   icono: "💳" },
  en_route:    { etiqueta: "Técnico en camino",  pildora: "pildora-camino",   icono: "🚗" },
  in_progress: { etiqueta: "Trabajo en curso",   pildora: "pildora-progreso", icono: "🛠️" },
  completed:   { etiqueta: "Por confirmar",      pildora: "pildora-progreso", icono: "🔎" },
  confirmed:   { etiqueta: "Completado",         pildora: "pildora-exito",    icono: "✅" },
  paid_out:    { etiqueta: "Liquidado",          pildora: "pildora-exito",    icono: "💰" },
  expired:     { etiqueta: "Sin técnicos",       pildora: "pildora-peligro",  icono: "😔" },
  cancelled:   { etiqueta: "Cancelada",          pildora: "pildora-neutra",   icono: "🚫" },
  disputed:    { etiqueta: "En disputa",         pildora: "pildora-peligro",  icono: "⚖️" },
  refunded:    { etiqueta: "Reembolsada",        pildora: "pildora-neutra",   icono: "↩️" },
  resolved:    { etiqueta: "Resuelta",           pildora: "pildora-exito",    icono: "🤝" },
};

export function presentacionEstado(estado: RequestStatus): Presentacion {
  return PRESENTACION[estado] ?? { etiqueta: estado, pildora: "pildora-neutra", icono: "•" };
}

/** Estados en los que el pulso de la píldora tiene sentido (algo está pasando). */
export function estadoEsVivo(estado: RequestStatus): boolean {
  return ["submitted", "matching", "accepted", "en_route", "in_progress"].includes(estado);
}

/** Hitos de la línea de tiempo, en orden. */
export const HITOS: { titulo: string; detalle: string; estados: RequestStatus[] }[] = [
  { titulo: "Solicitud enviada", detalle: "Buscando técnicos cercanos", estados: ["submitted", "matching"] },
  { titulo: "Técnico asignado",  detalle: "Confirma el pago para arrancar", estados: ["accepted"] },
  { titulo: "En camino",         detalle: "El técnico se dirige a tu dirección", estados: ["en_route"] },
  { titulo: "Trabajo en curso",  detalle: "El técnico está en tu domicilio", estados: ["in_progress"] },
  { titulo: "Terminado",         detalle: "Confirma la conformidad", estados: ["completed"] },
  { titulo: "Confirmado",        detalle: "Servicio cerrado y calificado", estados: ["confirmed", "paid_out"] },
];

export function indiceHito(estado: RequestStatus): number {
  const i = HITOS.findIndex((h) => h.estados.includes(estado));
  return i === -1 ? -1 : i;
}

const TECNICO: Record<TechStatus, Presentacion> = {
  pending_review: { etiqueta: "En revisión", pildora: "pildora-espera",  icono: "⏳" },
  approved:       { etiqueta: "Verificado",  pildora: "pildora-exito",   icono: "✅" },
  rejected:       { etiqueta: "Rechazado",   pildora: "pildora-peligro", icono: "⚠️" },
  suspended:      { etiqueta: "Suspendido",  pildora: "pildora-peligro", icono: "⛔" },
};

export function presentacionTecnico(estado: TechStatus): Presentacion {
  return TECNICO[estado];
}
