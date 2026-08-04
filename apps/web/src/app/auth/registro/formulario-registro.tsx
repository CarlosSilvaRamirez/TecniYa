"use client";

import { useActionState } from "react";
import { registrarse, type EstadoFormulario } from "../actions";
import estilos from "../auth.module.css";

const ESTADO_INICIAL: EstadoFormulario = {};

const ROLES = [
  {
    valor: "client",
    icono: "🏠",
    titulo: "Soy cliente",
    desc: "Necesito contratar un técnico",
  },
  {
    valor: "technician",
    icono: "🔧",
    titulo: "Soy técnico",
    desc: "Quiero recibir trabajos",
  },
] as const;

export function FormularioRegistro({ rolInicial }: { rolInicial: "client" | "technician" }) {
  const [estado, accion, enviando] = useActionState(registrarse, ESTADO_INICIAL);

  return (
    <form action={accion} className={estilos.formulario} noValidate>
      {estado.error ? (
        <p className={estilos.error} role="alert" aria-live="polite">
          {estado.error}
        </p>
      ) : null}

      <div className={estilos.campo}>
        <span className={estilos.etiqueta}>¿Cómo vas a usar Yasta?</span>
        <div className={estilos.selectorRol}>
          {ROLES.map((rol) => (
            <label key={rol.valor} className={estilos.opcionRol}>
              <input
                type="radio"
                name="role"
                value={rol.valor}
                defaultChecked={rol.valor === rolInicial}
                disabled={enviando}
              />
              <span className={estilos.opcionRolCuerpo}>
                <span className={estilos.opcionRolIcono}>{rol.icono}</span>
                <span className={estilos.opcionRolTitulo}>{rol.titulo}</span>
                <span className={estilos.opcionRolDesc}>{rol.desc}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className={estilos.campo}>
        <label className={estilos.etiqueta} htmlFor="register-name">
          Nombre completo
        </label>
        <input
          className={estilos.entrada}
          type="text"
          id="register-name"
          name="full_name"
          autoComplete="name"
          placeholder="Rosa Delgado Ruiz"
          required
          disabled={enviando}
        />
      </div>

      <div className={estilos.campo}>
        <label className={estilos.etiqueta} htmlFor="register-phone">
          Número de celular
        </label>
        <input
          className={estilos.entrada}
          type="tel"
          id="register-phone"
          name="phone"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="987654321"
          maxLength={9}
          required
          disabled={enviando}
        />
        <span className={estilos.pista}>9 dígitos. Lo usamos para coordinar el servicio.</span>
      </div>

      <div className={estilos.campo}>
        <label className={estilos.etiqueta} htmlFor="register-email">
          Correo electrónico
        </label>
        <input
          className={estilos.entrada}
          type="email"
          id="register-email"
          name="email"
          autoComplete="email"
          placeholder="tucorreo@ejemplo.com"
          required
          disabled={enviando}
        />
      </div>

      <div className={estilos.campo}>
        <label className={estilos.etiqueta} htmlFor="register-password">
          Contraseña
        </label>
        <input
          className={estilos.entrada}
          type="password"
          id="register-password"
          name="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          minLength={8}
          required
          disabled={enviando}
        />
      </div>

      <button
        type="submit"
        className={`btn btn-primary ${estilos.enviar}`}
        id="register-submit"
        disabled={enviando}
      >
        {enviando ? "Creando tu cuenta…" : "Registrarme"}
      </button>
    </form>
  );
}
