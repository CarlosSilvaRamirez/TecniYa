"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoFormulario } from "../actions";
import { CampoPassword } from "../campo-password";
import estilos from "../auth.module.css";

const ESTADO_INICIAL: EstadoFormulario = {};

export function FormularioLogin({ siguiente }: { siguiente?: string }) {
  const [estado, accion, enviando] = useActionState(iniciarSesion, ESTADO_INICIAL);

  return (
    <form action={accion} className={estilos.formulario} noValidate>
      {siguiente ? <input type="hidden" name="next" value={siguiente} /> : null}

      {estado.error ? (
        <p className={estilos.error} role="alert" aria-live="polite">
          {estado.error}
        </p>
      ) : null}

      <div className="campo">
        <label className="etiqueta" htmlFor="login-email">
          Correo electrónico
        </label>
        <input
          className="entrada"
          type="email"
          id="login-email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="tucorreo@ejemplo.com"
          required
          disabled={enviando}
        />
      </div>

      <div className="campo">
        <label className="etiqueta" htmlFor="login-password">
          Contraseña
        </label>
        <CampoPassword
          id="login-password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          disabled={enviando}
        />
      </div>

      <button
        type="submit"
        className={`btn btn-primary btn-lg btn-bloque ${estilos.enviar}`}
        id="login-submit"
        data-cargando={enviando ? "true" : undefined}
        disabled={enviando}
      >
        Entrar
      </button>
    </form>
  );
}
