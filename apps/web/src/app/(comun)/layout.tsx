import { requiereSesion } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";
import { NavInferior } from "@/components/nav-inferior";

/** Pantallas que existen para los tres roles: cuenta y notificaciones. */
export default async function ComunLayout({ children }: { children: React.ReactNode }) {
  const sesion = await requiereSesion();

  return (
    <>
      <CabeceraApp sesion={sesion} />
      <main id="contenido">{children}</main>
      <NavInferior rol={sesion.role} />
    </>
  );
}
