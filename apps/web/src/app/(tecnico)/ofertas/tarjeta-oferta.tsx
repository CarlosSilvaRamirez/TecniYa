"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { cuentaAtras, soles } from "@/lib/formato";
import { PRECIO_MAXIMO } from "@yasta/shared";
import { aceptarOferta, rechazarOferta } from "./actions";

export type Oferta = {
  id: string;
  expires_at: string;
  rubro: string;
  descripcion: string;
  direccion: string;
  urgencia: string | null;
  cliente: string;
  precioMin: number | null;
  precioMax: number | null;
};

const URGENCIA_COPY: Record<string, { texto: string; clase: string }> = {
  urgente: { texto: "🔥 Urgente", clase: "pildora-peligro" },
  normal: { texto: "⏱️ Cuanto antes", clase: "pildora-espera" },
  flexible: { texto: "🗓️ Sin apuro", clase: "pildora-neutra" },
};

export function TarjetaOferta({ oferta }: { oferta: Oferta }) {
  const router = useRouter();
  const { correr, enCurso } = useAccion();

  const [restantes, setRestantes] = useState(() =>
    Math.max(0, Math.floor((new Date(oferta.expires_at).getTime() - Date.now()) / 1000))
  );
  const [cotizando, setCotizando] = useState(false);
  const [precio, setPrecio] = useState(String(oferta.precioMin ?? 80));

  // Cuenta atrás local. Al llegar a cero refrescamos: el servidor ya la expiró.
  useEffect(() => {
    if (restantes <= 0) {
      router.refresh();
      return;
    }
    const id = setInterval(() => setRestantes((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [restantes, router]);

  const total = Number(precio) || 0;
  const comision = Math.round(total * 0.15 * 100) / 100;
  const paraTi = Math.round((total - comision) * 100) / 100;
  const precioValido = total > 0 && total <= PRECIO_MAXIMO;

  const duracionTotal = 300; // TTL de la oferta, en segundos.
  const porcentaje = Math.min(100, (restantes / duracionTotal) * 100);
  const urgente = restantes < 60;

  const aceptar = () =>
    correr(
      async () => {
        const resultado = await aceptarOferta(oferta.id, total);
        if (resultado.ok) router.push("/mis-trabajos");
        return resultado;
      },
      { exito: "¡Trabajo tomado! Te avisamos cuando el cliente pague." }
    );

  const rechazar = () =>
    correr(async () => {
      const resultado = await rechazarOferta(oferta.id);
      if (resultado.ok) router.refresh();
      return resultado;
    });

  if (restantes <= 0) return null;

  const urgencia = URGENCIA_COPY[oferta.urgencia ?? "normal"] ?? URGENCIA_COPY.normal;

  return (
    <article className="tarjeta tarjeta-acento anim-entrada">
      <div className="fila-entre" style={{ alignItems: "flex-start" }}>
        <span className="pildora pildora-marca">{oferta.rubro}</span>
        <span className={`pildora ${urgencia.clase}`}>{urgencia.texto}</span>
      </div>

      <p className="texto-sec mt-md" style={{ fontStyle: "italic" }}>
        «{oferta.descripcion}»
      </p>

      <div
        className="mt-md texto-sm"
        style={{
          padding: "0.75rem 1rem",
          background: "var(--color-surface-sunken)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <p>👤 <strong>{oferta.cliente}</strong></p>
        <p className="texto-mudo mt-sm">📍 {oferta.direccion}</p>
        {oferta.precioMin && oferta.precioMax ? (
          <p className="texto-mudo">
            💡 Referencia del rubro: {soles(oferta.precioMin)} – {soles(oferta.precioMax)}
          </p>
        ) : null}
      </div>

      {/* Tiempo restante */}
      <div className="mt-md">
        <div className="fila-entre texto-xs texto-fuerte">
          <span className="texto-mudo">TIEMPO PARA RESPONDER</span>
          <span style={{ color: urgente ? "var(--color-danger)" : "var(--color-text-secondary)" }}>
            {cuentaAtras(restantes)}
          </span>
        </div>
        <div className="contador-barra mt-sm">
          <div
            className="contador-relleno"
            data-urgente={urgente ? "true" : undefined}
            style={{ width: `${porcentaje}%` }}
          />
        </div>
      </div>

      {/* Cotización */}
      {cotizando ? (
        <div className="pila mt-md">
          <div className="campo">
            <label className="etiqueta" htmlFor={`precio-${oferta.id}`}>
              ¿Cuánto cobras por este trabajo?
            </label>
            <div className="entrada-grupo">
              <span className="prefijo">S/</span>
              <input
                id={`precio-${oferta.id}`}
                className="entrada"
                inputMode="decimal"
                value={precio}
                onChange={(e) => setPrecio(e.target.value.replace(/[^\d.]/g, ""))}
                autoFocus
              />
            </div>
            <span className="pista">
              El cliente ve este precio y paga por adelantado. No pidas dinero extra en el sitio.
            </span>
          </div>

          <div
            className="texto-sm"
            style={{
              padding: "0.75rem 1rem",
              background: "var(--color-success-soft)",
              borderRadius: "var(--radius-md)",
            }}
          >
            <div className="fila-entre">
              <span>Comisión Yasta (15 %)</span>
              <span>−{soles(comision)}</span>
            </div>
            <div className="fila-entre texto-fuerte mt-sm">
              <span>Recibes</span>
              <span className="monto" style={{ color: "var(--color-success)" }}>{soles(paraTi)}</span>
            </div>
          </div>

          <div className="fila" style={{ gap: "0.5rem" }}>
            <button type="button" className="btn btn-secondary" onClick={() => setCotizando(false)}>
              Atrás
            </button>
            <button
              type="button"
              className="btn btn-primary crecer"
              onClick={() => void aceptar()}
              disabled={!precioValido || enCurso}
              data-cargando={enCurso ? "true" : undefined}
            >
              ⚡ Tomar el trabajo
            </button>
          </div>
        </div>
      ) : (
        <div className="fila mt-md" style={{ gap: "0.5rem" }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void rechazar()}
            disabled={enCurso}
          >
            No puedo
          </button>
          <button
            type="button"
            className="btn btn-primary crecer"
            onClick={() => setCotizando(true)}
          >
            Cotizar y aceptar
          </button>
        </div>
      )}
    </article>
  );
}
