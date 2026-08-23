"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { esRutaActiva, type Enlace } from "@/lib/navegacion";

export function EnlacesEscritorio({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();

  return (
    <nav className="nav-escritorio" aria-label="Navegación principal">
      {enlaces
        .filter((e) => e.href !== "/cuenta") // La cuenta vive en el menú del avatar.
        .map((enlace) => (
          <Link
            key={enlace.href}
            href={enlace.href}
            className="nav-enlace"
            aria-current={esRutaActiva(enlace.href, ruta) ? "page" : undefined}
          >
            {enlace.texto}
          </Link>
        ))}
    </nav>
  );
}
