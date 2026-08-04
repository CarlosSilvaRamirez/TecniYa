import { redirect } from "next/navigation";
import { obtenerSesion, RUTA_POR_ROL, rutaSeguraODefecto } from "@/lib/auth";
import { FormularioLogin } from "./formulario-login";
import estilos from "../auth.module.css";

export const metadata = { title: "Inicia sesión | Yasta" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; verificar?: string }>;
}) {
  const { next, verificar } = await searchParams;

  // Si ya hay sesión, no tiene sentido mostrar el login.
  const sesion = await obtenerSesion();
  if (sesion) {
    redirect(rutaSeguraODefecto(next, RUTA_POR_ROL[sesion.role]));
  }

  return (
    <main className={estilos.pantalla}>
      <div className={estilos.tarjeta}>
        <a href="/" className={`${estilos.volver} animate-fade-in`}>
          ← Volver al inicio
        </a>

        <div className="card animate-scale-up">
          <h1 className={`${estilos.titulo} animate-fade-in-up delay-100`}>Inicia sesión</h1>
          <p className={`${estilos.subtitulo} animate-fade-in-up delay-200`}>Ingresa a tu cuenta de Yasta.</p>

          {verificar ? (
            <p className={`${estilos.aviso} animate-fade-in-up delay-300`} style={{ marginBottom: "1rem" }}>
              Te enviamos un correo para confirmar tu cuenta. Ábrelo y luego inicia sesión.
            </p>
          ) : null}

          <div className="animate-fade-in-up delay-300">
            <FormularioLogin siguiente={next} />
          </div>

          <p className={`${estilos.pie} animate-fade-in-up delay-400`}>
            ¿No tienes cuenta? <a href="/auth/registro">Regístrate gratis</a>
          </p>
        </div>
      </div>
    </main>
  );
}
