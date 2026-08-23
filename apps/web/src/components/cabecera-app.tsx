import Link from "next/link";
import { CampanaNotificaciones } from "./campana-notificaciones";
import { MarcaYasta } from "./marca-yasta";
import { EnlacesEscritorio } from "./enlaces-escritorio";
import { MenuUsuario } from "./menu-usuario";
import { BotonTema } from "./tema";
import { NAVEGACION } from "@/lib/navegacion";
import type { Sesion } from "@/lib/auth";

/** Cabecera fija de las áreas privadas. En móvil la navegación baja al pie. */
export function CabeceraApp({ sesion }: { sesion: Sesion }) {
  return (
    <header className="cabecera">
      <div className={`container cabecera-interior`}>
        <Link href="/" className="logo" aria-label="Yasta, inicio">
          <MarcaYasta tamano={26} />
        </Link>

        <EnlacesEscritorio enlaces={NAVEGACION[sesion.role]} />

        <div className="fila" style={{ gap: "0.25rem" }}>
          <BotonTema />
          <CampanaNotificaciones usuarioId={sesion.userId} esCliente={sesion.role === "client"} />
          <MenuUsuario sesion={sesion} />
        </div>
      </div>
    </header>
  );
}
