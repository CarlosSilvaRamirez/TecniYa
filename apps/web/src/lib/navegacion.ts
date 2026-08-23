import type { UserRole } from "@yasta/shared";

export type Enlace = { href: string; texto: string; icono: string };

/**
 * Menú de cada rol. Se usa igual en la barra superior de escritorio y en la
 * barra inferior de móvil, así que el orden importa: lo primero es lo que la
 * persona hace todos los días.
 */
export const NAVEGACION: Record<UserRole, Enlace[]> = {
  client: [
    { href: "/solicitar", texto: "Solicitar", icono: "➕" },
    { href: "/mis-servicios", texto: "Servicios", icono: "🧾" },
    { href: "/notificaciones", texto: "Avisos", icono: "🔔" },
    { href: "/cuenta", texto: "Cuenta", icono: "👤" },
  ],
  technician: [
    { href: "/ofertas", texto: "Ofertas", icono: "📡" },
    { href: "/mis-trabajos", texto: "Trabajos", icono: "🛠️" },
    { href: "/ganancias", texto: "Ganancias", icono: "💰" },
    { href: "/cuenta", texto: "Cuenta", icono: "👤" },
  ],
  admin: [
    { href: "/verificar", texto: "Técnicos", icono: "🪪" },
    { href: "/panel/solicitudes", texto: "Solicitudes", icono: "📋" },
    { href: "/panel/liquidaciones", texto: "Pagos", icono: "💸" },
    { href: "/cuenta", texto: "Cuenta", icono: "👤" },
  ],
};

export const NOMBRE_ROL: Record<UserRole, string> = {
  client: "Cliente",
  technician: "Técnico",
  admin: "Administrador",
};

/** Marca activo también las subrutas (`/mis-servicios/abc` activa `/mis-servicios`). */
export function esRutaActiva(href: string, rutaActual: string): boolean {
  return rutaActual === href || rutaActual.startsWith(href + "/");
}
