import Link from "next/link";
import { cerrarSesion } from "@/app/auth/actions";
import { EnlaceNav } from "./enlace-nav";
import type { Sesion } from "@/lib/auth";
import type { UserRole } from "@yasta/shared";
import estilos from "./cabecera-app.module.css";

const NAVEGACION: Record<UserRole, { href: string; texto: string }[]> = {
  client: [
    { href: "/solicitar", texto: "Solicitar servicio" },
    { href: "/mis-servicios", texto: "Mis servicios" },
  ],
  technician: [
    { href: "/ofertas", texto: "Ofertas" },
    { href: "/mis-trabajos", texto: "Mis trabajos" },
  ],
  admin: [{ href: "/verificar", texto: "Verificar técnicos" }],
};

const NOMBRE_ROL: Record<UserRole, string> = {
  client: "Cliente",
  technician: "Técnico",
  admin: "Administrador",
};

export function CabeceraApp({ sesion }: { sesion: Sesion }) {
  return (
    <header className={estilos.cabecera}>
      <div className={`container ${estilos.interior}`}>
        <Link href="/" className={estilos.logo}>
          <span>⚡</span> Yasta
        </Link>

        <nav className={estilos.navegacion}>
          {NAVEGACION[sesion.role].map((enlace) => (
            <EnlaceNav key={enlace.href} href={enlace.href}>
              {enlace.texto}
            </EnlaceNav>
          ))}
        </nav>

        <div className={estilos.usuario}>
          <span className={estilos.datos}>
            <span className={estilos.nombre}>{sesion.fullName}</span>
            <span className={estilos.rol}>{NOMBRE_ROL[sesion.role]}</span>
          </span>
          <form action={cerrarSesion}>
            <button type="submit" className={estilos.salir} id="cerrar-sesion">
              Salir
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
