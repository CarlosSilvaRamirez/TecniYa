"use client";

import { useEffect } from "react";

/**
 * Último recurso: si un Server Component revienta, esto evita la pantalla
 * blanca y da una salida al usuario.
 */
export default function ErrorGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="pantalla centrado" id="contenido">
      <div className="vacio anim-escalar">
        <div className="vacio-icono" aria-hidden="true">😵</div>
        <h1 style={{ fontSize: "1.5rem" }}>Algo se rompió de nuestro lado</h1>
        <p>Vuelve a intentarlo. Si sigue pasando, escríbenos y lo revisamos.</p>
        {error.digest ? (
          <p className="texto-xs texto-mudo mt-sm">Código: {error.digest}</p>
        ) : null}
        <button type="button" className="btn btn-primary mt-md" onClick={reset}>
          Reintentar
        </button>
      </div>
    </main>
  );
}
