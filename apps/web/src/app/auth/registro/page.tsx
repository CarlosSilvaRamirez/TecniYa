import { redirect } from "next/navigation";
import { obtenerSesion, RUTA_POR_ROL } from "@/lib/auth";
import { FormularioRegistro } from "./formulario-registro";
import estilos from "../auth.module.css";

export const metadata = { title: "Crea tu cuenta | Yasta" };

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;

  const sesion = await obtenerSesion();
  if (sesion) redirect(RUTA_POR_ROL[sesion.role]);

  return (
    <main className={estilos.pantalla}>
      <div className={estilos.tarjeta}>
        <a href="/" className={`${estilos.volver} animate-fade-in`}>
          ← Volver al inicio
        </a>

        <div className="card animate-scale-up">
          <h1 className={`${estilos.titulo} animate-fade-in-up delay-100`}>Crea tu cuenta</h1>
          <p className={`${estilos.subtitulo} animate-fade-in-up delay-200`}>Únete a Yasta en segundos.</p>

          <div className="animate-fade-in-up delay-300">
            <FormularioRegistro rolInicial={role === "technician" ? "technician" : "client"} />
          </div>

          <p className={`${estilos.pie} animate-fade-in-up delay-400`}>
            ¿Ya tienes cuenta? <a href="/auth/login">Inicia sesión</a>
          </p>
        </div>
      </div>
    </main>
  );
}
