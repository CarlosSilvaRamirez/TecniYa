"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { RUTA_POR_ROL, rutaSeguraODefecto } from "@/lib/auth";
import type { UserRole } from "@yasta/shared";

export type EstadoFormulario = { error?: string };

const LONGITUD_MINIMA_PASSWORD = 8;

/** Traduce los errores de Supabase Auth, que llegan en inglés. */
function traducirError(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (m.includes("email not confirmed")) return "Debes confirmar tu correo antes de entrar.";
  if (m.includes("user already registered") || m.includes("already been registered")) {
    return "Ya existe una cuenta con ese correo. Inicia sesión.";
  }
  if (m.includes("password should be at least")) {
    return `La contraseña debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres.`;
  }
  if (m.includes("unable to validate email") || m.includes("invalid email")) {
    return "El correo electrónico no es válido.";
  }
  if (m.includes("rate limit") || m.includes("too many requests")) {
    return "Demasiados intentos. Espera un momento y vuelve a intentarlo.";
  }
  return "No pudimos completar la operación. Inténtalo de nuevo.";
}

function texto(formData: FormData, campo: string): string {
  return String(formData.get(campo) ?? "").trim();
}

export async function iniciarSesion(
  _estadoPrevio: EstadoFormulario,
  formData: FormData
): Promise<EstadoFormulario> {
  const email = texto(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const siguiente = texto(formData, "next");

  if (!email || !password) {
    return { error: "Completa tu correo y tu contraseña." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { error: traducirError(error?.message ?? "") };
  }

  const { data: perfil } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  const destino = rutaSeguraODefecto(
    siguiente || undefined,
    RUTA_POR_ROL[perfil?.role ?? "client"]
  );

  revalidatePath("/", "layout");
  redirect(destino);
}

export async function registrarse(
  _estadoPrevio: EstadoFormulario,
  formData: FormData
): Promise<EstadoFormulario> {
  const fullName = texto(formData, "full_name");
  const phone = texto(formData, "phone").replace(/\s+/g, "");
  const email = texto(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const rolSolicitado = texto(formData, "role");

  // El rol nunca se acepta a ciegas: el trigger de la base de datos vuelve a
  // validarlo y degrada cualquier valor distinto de estos dos a 'client'.
  const role: Exclude<UserRole, "admin"> =
    rolSolicitado === "technician" ? "technician" : "client";

  if (fullName.length < 3) {
    return { error: "Escribe tu nombre completo." };
  }
  if (!/^9\d{8}$/.test(phone)) {
    return { error: "El celular debe tener 9 dígitos y empezar con 9." };
  }
  if (!email.includes("@")) {
    return { error: "El correo electrónico no es válido." };
  }
  if (password.length < LONGITUD_MINIMA_PASSWORD) {
    return { error: `La contraseña debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres.` };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone, role } },
  });

  if (error) return { error: traducirError(error.message) };

  // Con la confirmación por correo desactivada el registro ya trae sesión.
  // Si algún día se reactiva, no habrá sesión y hay que avisar al usuario.
  if (!data.session) {
    redirect("/auth/login?verificar=1");
  }

  revalidatePath("/", "layout");
  redirect(RUTA_POR_ROL[role]);
}

export async function cerrarSesion(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();

  revalidatePath("/", "layout");
  redirect("/auth/login");
}
