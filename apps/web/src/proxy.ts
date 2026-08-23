import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rutas que exigen sesión. La comprobación de **rol** no se hace aquí sino en
 * cada layout, que sí puede consultar el perfil: el proxy solo hace el chequeo
 * optimista de "hay sesión o no".
 */
const RUTAS_PRIVADAS = [
  "/solicitar",
  "/mis-servicios",
  "/solicitudes",
  "/ofertas",
  "/mis-trabajos",
  "/onboarding",
  "/ganancias",
  "/verificar",
  "/panel",
  "/cuenta",
  "/notificaciones",
];

export async function proxy(request: NextRequest) {
  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          respuesta = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            respuesta.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresca la sesión del usuario (importante: no eliminar esta línea).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ruta = request.nextUrl.pathname;
  const esPrivada = RUTAS_PRIVADAS.some((r) => ruta === r || ruta.startsWith(r + "/"));

  if (!user && esPrivada) {
    const login = new URL("/auth/login", request.url);
    login.searchParams.set("next", ruta);
    return NextResponse.redirect(login);
  }

  // A quien ya tiene sesión y entra al login o al registro lo redirigen esas
  // propias páginas, que sí conocen su rol y lo mandan a su área.
  return respuesta;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
