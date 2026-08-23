import Link from "next/link";
import { redirect } from "next/navigation";
import { MarcaYasta } from "@/components/marca-yasta";
import { obtenerSesion, RUTA_POR_ROL, rutaSeguraODefecto } from "@/lib/auth";
import { FormularioLogin } from "./formulario-login";
import estilos from "../auth.module.css";

export const metadata = { title: "Inicia sesión" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; verificar?: string; error?: string }>;
}) {
  const { next, verificar, error } = await searchParams;

  const sesion = await obtenerSesion();
  if (sesion) redirect(rutaSeguraODefecto(next, RUTA_POR_ROL[sesion.role]));

  return (
    <main className={estilos.pantalla} id="contenido">
      <div className={estilos.tarjeta}>
        <Link href="/" className={estilos.volver}>← Volver al inicio</Link>

        <div className="tarjeta anim-escalar">
          <Link href="/" className={estilos.marca} aria-label="Yasta, inicio">
            <MarcaYasta tamano={26} />
          </Link>

          <h1 className={estilos.titulo}>Inicia sesión</h1>
          <p className={estilos.subtitulo}>Entra a tu cuenta para seguir tus servicios.</p>

          {verificar ? (
            <p className={estilos.aviso} style={{ marginBottom: "1rem" }}>
              Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión.
            </p>
          ) : null}

          {error ? (
            <p className={estilos.error} style={{ marginBottom: "1rem" }} role="alert">
              {error === "enlace_expirado"
                ? "El enlace expiró. Pide uno nuevo."
                : "El enlace no es válido."}
            </p>
          ) : null}

          <FormularioLogin siguiente={next} />

          <p className={estilos.pie}>
            ¿No tienes cuenta? <Link href="/auth/registro">Regístrate gratis</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
