"use client";

import { useActionState } from "react";
import { iniciarSesion, type EstadoFormulario } from "../actions";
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

      <div className={estilos.campo}>
        <label className={estilos.etiqueta} htmlFor="login-email">
          Correo electrónico
        </label>
        <input
          className={estilos.entrada}
          type="email"
          id="login-email"
          name="email"
          autoComplete="email"
          placeholder="tucorreo@ejemplo.com"
          required
          disabled={enviando}
        />
      </div>

      <div className={estilos.campo}>
        <label className={estilos.etiqueta} htmlFor="login-password">
          Contraseña
        </label>
        <input
          className={estilos.entrada}
          type="password"
          id="login-password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          required
          disabled={enviando}
        />
      </div>

      <button
        type="submit"
        className={`btn btn-primary ${estilos.enviar}`}
        id="login-submit"
        disabled={enviando}
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
