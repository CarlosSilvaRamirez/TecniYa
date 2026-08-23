/** Utilidades de presentación compartidas por servidor y cliente. */

const SOLES = new Intl.NumberFormat("es-PE", {
  style: "currency",
  currency: "PEN",
  minimumFractionDigits: 2,
});

/** `120` → `S/ 120.00`. */
export function soles(monto: number | string | null | undefined): string {
  const n = Number(monto ?? 0);
  return SOLES.format(Number.isFinite(n) ? n : 0).replace(/ /g, " ");
}

const FECHA_LARGA = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

export function fechaLarga(iso: string | null | undefined): string {
  if (!iso) return "—";
  return FECHA_LARGA.format(new Date(iso));
}

export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" })
    .format(new Date(iso));
}

/** "hace 5 min", "hace 2 h", "ayer"… Sin librerías. */
export function haceRato(iso: string | null | undefined): string {
  if (!iso) return "";
  const segundos = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);

  if (segundos < 60) return "hace un momento";
  if (segundos < 3600) return `hace ${Math.floor(segundos / 60)} min`;
  if (segundos < 86400) return `hace ${Math.floor(segundos / 3600)} h`;
  if (segundos < 172800) return "ayer";
  if (segundos < 2592000) return `hace ${Math.floor(segundos / 86400)} días`;
  return fechaCorta(iso);
}

/** Cuenta atrás en `m:ss` a partir de segundos restantes. */
export function cuentaAtras(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Iniciales para el avatar: "Rosa Delgado Ruiz" → "RD". */
export function iniciales(nombre: string | null | undefined): string {
  const partes = (nombre ?? "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

/** Solo el primer nombre, para saludos. */
export function primerNombre(nombre: string | null | undefined): string {
  return (nombre ?? "").trim().split(/\s+/)[0] || "";
}

/** `5000` → `5 km`; `800` → `800 m`. */
export function distancia(metros: number | null | undefined): string {
  const m = Number(metros ?? 0);
  if (!Number.isFinite(m) || m <= 0) return "—";
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace(/\.0$/, "")} km`;
}

/** Enlace `tel:` normalizado a Perú. */
export function enlaceTelefono(telefono: string | null | undefined): string | null {
  const limpio = (telefono ?? "").replace(/\D/g, "");
  if (limpio.length < 9) return null;
  return `tel:+51${limpio.slice(-9)}`;
}
