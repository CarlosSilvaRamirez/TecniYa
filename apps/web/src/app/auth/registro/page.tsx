import Link from "next/link";
import { redirect } from "next/navigation";
import { MarcaYasta } from "@/components/marca-yasta";
import { obtenerSesion, RUTA_POR_ROL } from "@/lib/auth";
import { FormularioRegistro } from "./formulario-registro";
import estilos from "../auth.module.css";

export const metadata = { title: "Crea tu cuenta" };

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;

  const sesion = await obtenerSesion();
  if (sesion) redirect(RUTA_POR_ROL[sesion.role]);

  const esTecnico = role === "technician";

  return (
    <main className={estilos.pantalla} id="contenido">
      <div className={estilos.tarjeta}>
        <Link href="/" className={estilos.volver}>← Volver al inicio</Link>

        <div className="tarjeta anim-escalar">
          <Link href="/" className={estilos.marca} aria-label="Yasta, inicio">
            <MarcaYasta tamano={26} />
          </Link>

          <h1 className={estilos.titulo}>
            {esTecnico ? "Empieza a recibir trabajos" : "Crea tu cuenta"}
          </h1>
          <p className={estilos.subtitulo}>
            {esTecnico
              ? "Verificamos tu identidad y te conectamos con clientes de tu zona."
              : "Únete a Yasta en menos de un minuto."}
          </p>

          <FormularioRegistro rolInicial={esTecnico ? "technician" : "client"} />

          <p className={estilos.pie}>
            ¿Ya tienes cuenta? <Link href="/auth/login">Inicia sesión</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
