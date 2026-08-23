"use client";

import { useActionState, useState } from "react";
import { registrarse, type EstadoFormulario } from "../actions";
import { CampoPassword } from "../campo-password";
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
  const [rol, setRol] = useState<string>(rolInicial);

  return (
    <form action={accion} className={estilos.formulario} noValidate>
      {estado.error ? (
        <p className={estilos.error} role="alert" aria-live="polite">
          {estado.error}
        </p>
      ) : null}

      <div className="campo">
        <span className="etiqueta">¿Cómo vas a usar Yasta?</span>
        <div className="opciones opciones-2" role="radiogroup" aria-label="Tipo de cuenta">
          {ROLES.map((opcion) => (
            <label key={opcion.valor} className="opcion">
              <input
                type="radio"
                name="role"
                value={opcion.valor}
                checked={rol === opcion.valor}
                onChange={() => setRol(opcion.valor)}
                disabled={enviando}
              />
              <span className="opcion-cuerpo">
                <span className="opcion-icono" aria-hidden="true">{opcion.icono}</span>
                <span className="opcion-titulo">{opcion.titulo}</span>
                <span className="opcion-desc">{opcion.desc}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="campo">
        <label className="etiqueta" htmlFor="register-name">
          Nombre completo
        </label>
        <input
          className="entrada"
          type="text"
          id="register-name"
          name="full_name"
          autoComplete="name"
          placeholder="Rosa Delgado Ruiz"
          required
          disabled={enviando}
        />
      </div>

      <div className="campo">
        <label className="etiqueta" htmlFor="register-phone">
          Número de celular
        </label>
        <input
          className="entrada"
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
        <span className="pista">9 dígitos. Lo usamos para coordinar el servicio.</span>
      </div>

      <div className="campo">
        <label className="etiqueta" htmlFor="register-email">
          Correo electrónico
        </label>
        <input
          className="entrada"
          type="email"
          id="register-email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="tucorreo@ejemplo.com"
          required
          disabled={enviando}
        />
      </div>

      <div className="campo">
        <label className="etiqueta" htmlFor="register-password">
          Contraseña
        </label>
        <CampoPassword
          id="register-password"
          name="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          minLength={8}
          disabled={enviando}
        />
      </div>

      <button
        type="submit"
        className={`btn btn-primary btn-lg btn-bloque ${estilos.enviar}`}
        id="register-submit"
        data-cargando={enviando ? "true" : undefined}
        disabled={enviando}
      >
        {rol === "technician" ? "Crear cuenta de técnico" : "Crear mi cuenta"}
      </button>

      <p className={estilos.legal}>
        Al registrarte aceptas los términos de servicio de Yasta y el tratamiento de tus datos
        para conectar clientes con técnicos.
      </p>
    </form>
  );
}
