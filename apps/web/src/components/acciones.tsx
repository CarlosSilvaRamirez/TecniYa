"use client";

import { useState, useTransition } from "react";
import { useTostadas } from "./tostadas";
import type { Resultado } from "@/lib/resultado";

/** Un `redirect()` dentro de una Server Action llega como excepción; no es un fallo. */
function esRedireccion(error: unknown): boolean {
  const digest = (error as { digest?: string })?.digest ?? "";
  return typeof digest === "string" && digest.startsWith("NEXT_REDIRECT");
}

/**
 * Ejecuta una Server Action mostrando estado de carga y avisando del error.
 * Devuelve `true` si salió bien, para que quien llama decida qué hacer después.
 */
export function useAccion() {
  const { avisar } = useTostadas();
  const [enCurso, setEnCurso] = useState(false);
  const [, iniciarTransicion] = useTransition();

  const correr = async (
    accion: () => Promise<Resultado<unknown> | void>,
    opciones?: { exito?: string }
  ): Promise<boolean> => {
    if (enCurso) return false;
    setEnCurso(true);
    try {
      const resultado = await accion();
      if (resultado && resultado.ok === false) {
        avisar(resultado.error, "error");
        setEnCurso(false);
        return false;
      }
      if (opciones?.exito) avisar(opciones.exito, "exito");
      iniciarTransicion(() => {});
      setEnCurso(false);
      return true;
    } catch (error) {
      if (esRedireccion(error)) throw error; // Next se encarga de navegar.
      console.error(error);
      avisar("No pudimos completar la acción. Inténtalo de nuevo.", "error");
      setEnCurso(false);
      return false;
    }
  };

  return { correr, enCurso };
}

/** Botón que dispara una Server Action y se bloquea mientras corre. */
export function BotonAccion({
  accion,
  children,
  className = "btn btn-primary",
  exito,
  confirmar,
  disabled,
  ...resto
}: {
  accion: () => Promise<Resultado<unknown> | void>;
  children: React.ReactNode;
  className?: string;
  exito?: string;
  /** Texto del diálogo de confirmación; si se omite, la acción es directa. */
  confirmar?: { titulo: string; detalle?: string; boton?: string };
  disabled?: boolean;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  const { correr, enCurso } = useAccion();
  const [preguntando, setPreguntando] = useState(false);

  const lanzar = () => correr(accion, { exito });

  return (
    <>
      <button
        type="button"
        className={className}
        data-cargando={enCurso ? "true" : undefined}
        disabled={disabled || enCurso}
        onClick={() => (confirmar ? setPreguntando(true) : lanzar())}
        {...resto}
      >
        {children}
      </button>

      {preguntando && confirmar ? (
        <DialogoConfirmar
          titulo={confirmar.titulo}
          detalle={confirmar.detalle}
          textoBoton={confirmar.boton}
          onCancelar={() => setPreguntando(false)}
          onAceptar={async () => {
            setPreguntando(false);
            await lanzar();
          }}
        />
      ) : null}
    </>
  );
}

export function DialogoConfirmar({
  titulo,
  detalle,
  textoBoton = "Confirmar",
  onAceptar,
  onCancelar,
}: {
  titulo: string;
  detalle?: string;
  textoBoton?: string;
  onAceptar: () => void | Promise<void>;
  onCancelar: () => void;
}) {
  return (
    <div
      className="modal-fondo"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancelar();
      }}
    >
      <div className="modal">
        <h3>{titulo}</h3>
        {detalle ? <p className="texto-sec texto-sm mt-sm">{detalle}</p> : null}
        <div className="fila mt-lg" style={{ gap: "0.5rem" }}>
          <button type="button" className="btn btn-secondary crecer" onClick={onCancelar}>
            Volver
          </button>
          <button type="button" className="btn btn-primary crecer" onClick={() => void onAceptar()}>
            {textoBoton}
          </button>
        </div>
      </div>
    </div>
  );
}
