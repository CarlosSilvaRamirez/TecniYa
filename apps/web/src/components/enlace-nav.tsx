"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import estilos from "./cabecera-app.module.css";

/** Enlace de navegación que se resalta cuando corresponde a la ruta actual. */
export function EnlaceNav({ href, children }: { href: string; children: React.ReactNode }) {
  const rutaActual = usePathname();
  const activo = rutaActual === href || rutaActual.startsWith(href + "/");

  return (
    <Link
      href={href}
      className={`${estilos.enlace} ${activo ? estilos.enlaceActivo : ""}`}
      aria-current={activo ? "page" : undefined}
    >
      {children}
    </Link>
  );
}
