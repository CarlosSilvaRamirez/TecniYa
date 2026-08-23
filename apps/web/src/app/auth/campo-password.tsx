"use client";

import { useState } from "react";
import estilos from "./auth.module.css";

/** Contraseña con interruptor de visibilidad: menos errores al escribir en móvil. */
export function CampoPassword({
  id,
  name,
  autoComplete,
  placeholder,
  minLength,
  disabled,
}: {
  id: string;
  name: string;
  autoComplete: string;
  placeholder?: string;
  minLength?: number;
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={estilos.password}>
      <input
        className="entrada"
        type={visible ? "text" : "password"}
        id={id}
        name={name}
        autoComplete={autoComplete}
        placeholder={placeholder}
        minLength={minLength}
        required
        disabled={disabled}
      />
      <button
        type="button"
        className={estilos.verPassword}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        tabIndex={-1}
      >
        {visible ? "🙈" : "👁️"}
      </button>
    </div>
  );
}
