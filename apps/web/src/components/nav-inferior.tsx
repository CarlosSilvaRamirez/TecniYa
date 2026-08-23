"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { esRutaActiva, NAVEGACION } from "@/lib/navegacion";
import type { UserRole } from "@yasta/shared";

/**
 * Barra de pestañas de móvil. Yasta se usa a pie de obra y con una mano:
 * las acciones frecuentes tienen que estar al alcance del pulgar.
 */
export function NavInferior({
  rol,
  contadores = {},
}: {
  rol: UserRole;
  /** Insignias por ruta, p. ej. `{ "/ofertas": 3 }`. */
  contadores?: Record<string, number>;
}) {
  const ruta = usePathname();

  return (
    <nav className="nav-inferior" aria-label="Navegación principal">
      {NAVEGACION[rol].map((enlace) => {
        const activo = esRutaActiva(enlace.href, ruta);
        const pendientes = contadores[enlace.href] ?? 0;
        const conContador = pendientes > 0;

        return (
          <Link
            key={enlace.href}
            href={enlace.href}
            className="nav-inferior-item"
            aria-current={activo ? "page" : undefined}
          >
            <span aria-hidden="true">{enlace.icono}</span>
            <span>{enlace.texto}</span>
            {conContador ? (
              <span className="contador" aria-label={`${pendientes} pendientes`}>
                {pendientes > 9 ? "9+" : pendientes}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
