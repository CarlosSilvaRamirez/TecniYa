"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

type Tipo = "exito" | "error" | "info";
type Tostada = { id: number; tipo: Tipo; texto: string };

const ICONOS: Record<Tipo, string> = { exito: "✅", error: "⚠️", info: "ℹ️" };

const Contexto = createContext<{
  avisar: (texto: string, tipo?: Tipo) => void;
} | null>(null);

/**
 * Sustituye a `alert()`: mensajes efímeros que no bloquean la interacción.
 * Vive en el layout raíz, así que cualquier componente cliente puede llamarlo.
 */
export function ProveedorTostadas({ children }: { children: React.ReactNode }) {
  const [tostadas, setTostadas] = useState<Tostada[]>([]);

  const cerrar = useCallback((id: number) => {
    setTostadas((previas) => previas.filter((t) => t.id !== id));
  }, []);

  const avisar = useCallback(
    (texto: string, tipo: Tipo = "info") => {
      const id = Date.now() + Math.random();
      setTostadas((previas) => [...previas.slice(-2), { id, tipo, texto }]);
      setTimeout(() => cerrar(id), tipo === "error" ? 6000 : 4000);
    },
    [cerrar]
  );

  const valor = useMemo(() => ({ avisar }), [avisar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="tostadas" role="status" aria-live="polite">
        {tostadas.map((t) => (
          <div key={t.id} className={`tostada tostada-${t.tipo}`}>
            <span className="tostada-icono" aria-hidden="true">{ICONOS[t.tipo]}</span>
            <span className="crecer">{t.texto}</span>
            <button
              type="button"
              className="tostada-cerrar"
              onClick={() => cerrar(t.id)}
              aria-label="Cerrar aviso"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export function useTostadas() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error("useTostadas necesita <ProveedorTostadas>.");
  return ctx;
}
