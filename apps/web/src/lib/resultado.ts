/**
 * Contrato único de las Server Actions: nunca lanzan al cliente, devuelven
 * un resultado que la UI sabe pintar. Así el usuario ve un mensaje en español
 * en vez de la pantalla de error de Next.
 */
export type Resultado<T = undefined> =
  | { ok: true; datos: T }
  | { ok: false; error: string };

export function ok(): Resultado;
export function ok<T>(datos: T): Resultado<T>;
export function ok<T>(datos?: T) {
  return { ok: true, datos } as Resultado<T>;
}

export function fallo(error: string): Resultado<never> {
  return { ok: false, error };
}

/**
 * Traduce un error de Postgres/PostgREST a algo legible.
 * Las funciones de la migración 00003 ya lanzan mensajes en español con
 * `RAISE EXCEPTION`, así que en la mayoría de casos basta con reenviarlos.
 */
export function mensajeDeError(error: unknown): string {
  const e = error as { message?: string; code?: string; details?: string } | null;
  const bruto = e?.message ?? "";

  if (e?.code === "23505") return "Ese registro ya existe.";
  if (e?.code === "42501" || bruto.includes("row-level security")) {
    return "No tienes permiso para hacer esto.";
  }
  if (bruto.includes("JWT") || bruto.includes("session")) {
    return "Tu sesión venció. Vuelve a iniciar sesión.";
  }
  if (bruto.toLowerCase().includes("fetch failed")) {
    return "No pudimos conectar con el servidor. Revisa tu conexión.";
  }

  // Los RAISE EXCEPTION propios llegan tal cual y ya están redactados.
  const limpio = bruto.replace(/^ERROR:\s*/i, "").trim();
  return limpio || "Algo salió mal. Vuelve a intentarlo.";
}
