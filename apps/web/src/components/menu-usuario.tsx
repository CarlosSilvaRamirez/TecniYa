"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cerrarSesion } from "@/app/auth/actions";
import { NOMBRE_ROL } from "@/lib/navegacion";
import { iniciales } from "@/lib/formato";
import type { Sesion } from "@/lib/auth";

export function MenuUsuario({ sesion }: { sesion: Sesion }) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  return (
    <div ref={contenedor} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="avatar"
        style={{ border: 0, cursor: "pointer" }}
        aria-label="Menú de tu cuenta"
        aria-expanded={abierto}
      >
        {iniciales(sesion.fullName)}
      </button>

      {abierto ? (
        <div className="menu-panel">
          <div style={{ padding: "0.5rem 0.75rem" }}>
            <p className="texto-fuerte" style={{ lineHeight: 1.25 }}>{sesion.fullName}</p>
            <p className="texto-xs texto-mudo">{NOMBRE_ROL[sesion.role]} · {sesion.email}</p>
          </div>

          <hr className="separador" style={{ margin: "0.25rem 0" }} />

          <Link href="/cuenta" className="menu-item" onClick={() => setAbierto(false)}>
            <span aria-hidden="true">👤</span> Mi cuenta
          </Link>
          <Link href="/notificaciones" className="menu-item" onClick={() => setAbierto(false)}>
            <span aria-hidden="true">🔔</span> Notificaciones
          </Link>

          <hr className="separador" style={{ margin: "0.25rem 0" }} />

          <form action={cerrarSesion}>
            <button type="submit" className="menu-item menu-item-peligro">
              <span aria-hidden="true">↩️</span> Cerrar sesión
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
