import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { RUTA_POR_ROL, rutaSeguraODefecto } from "@/lib/auth";

/**
 * Punto de retorno de los enlaces de Supabase Auth (confirmación de correo,
 * recuperación de contraseña y, más adelante, proveedores externos).
 * Canjea el `code` por una sesión y manda al usuario a su área.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const siguiente = searchParams.get("next") ?? undefined;

  if (!code) {
    return NextResponse.redirect(new URL("/auth/login?error=enlace_invalido", origin));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(new URL("/auth/login?error=enlace_expirado", origin));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: perfil } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).single()
    : { data: null };

  const destino = rutaSeguraODefecto(siguiente, RUTA_POR_ROL[perfil?.role ?? "client"]);
  return NextResponse.redirect(new URL(destino, origin));
}
