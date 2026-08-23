import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@yasta/shared";

/** Página de inicio de cada rol tras iniciar sesión. */
export const RUTA_POR_ROL: Record<UserRole, string> = {
  client: "/solicitar",
  technician: "/ofertas",
  admin: "/verificar",
};

export type Sesion = {
  userId: string;
  email: string | null;
  fullName: string;
  role: UserRole;
};

/**
 * Devuelve la sesión con el perfil del usuario, o `null` si no hay sesión.
 * Memoizado por petición: varios layouts pueden llamarlo sin repetir consultas.
 */
export const obtenerSesion = cache(async (): Promise<Sesion | null> => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: perfil } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  // El perfil lo crea un trigger al registrarse; si falta, la sesión no sirve.
  if (!perfil) return null;

  return {
    userId: user.id,
    email: user.email ?? null,
    fullName: perfil.full_name,
    role: perfil.role,
  };
});

/**
 * Exige sesión y uno de los roles indicados.
 * Sin sesión manda al login; con el rol equivocado, al área que sí le toca.
 */
export async function requiereRol(...roles: UserRole[]): Promise<Sesion> {
  const sesion = await obtenerSesion();

  if (!sesion) redirect("/auth/login");
  if (!roles.includes(sesion.role)) redirect(RUTA_POR_ROL[sesion.role]);

  return sesion;
}

/** Exige sesión de cualquier rol. */
export async function requiereSesion(): Promise<Sesion> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/auth/login");
  return sesion;
}

export type FichaTecnico = {
  status: UserTechStatus;
  onboardingDone: boolean;
  isAvailable: boolean;
  rejectionReason: string | null;
};

type UserTechStatus = "pending_review" | "approved" | "rejected" | "suspended";

/**
 * Ficha del técnico autenticado. Si todavía no completó el onboarding lo manda
 * a completarlo: sin rubros ni zona base el motor de matching no puede verlo.
 */
export const obtenerFichaTecnico = cache(async (): Promise<FichaTecnico | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("technicians")
    .select("status, onboarding_done, is_available, rejection_reason")
    .eq("id", user.id)
    .single();

  if (!data) return null;

  return {
    status: data.status,
    onboardingDone: data.onboarding_done,
    isAvailable: data.is_available,
    rejectionReason: data.rejection_reason,
  };
});

/** Igual que `requiereRol("technician")` pero además exige onboarding hecho. */
export async function requiereTecnicoListo(): Promise<Sesion> {
  const sesion = await requiereRol("technician");
  const ficha = await obtenerFichaTecnico();
  if (!ficha?.onboardingDone) redirect("/onboarding");
  return sesion;
}

/** Solo acepta rutas internas, para no reenviar al usuario a un dominio ajeno. */
export function rutaSeguraODefecto(destino: string | undefined, porDefecto: string): string {
  if (!destino) return porDefecto;
  if (!destino.startsWith("/") || destino.startsWith("//")) return porDefecto;
  return destino;
}
