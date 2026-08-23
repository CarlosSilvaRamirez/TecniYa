"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { soles } from "@/lib/formato";
import { abrirDisputa, cancelarServicio, confirmarServicio, iniciarPago } from "./actions";

/* -------------------------------------------------------------------------- */
/* Pago                                                                        */
/* -------------------------------------------------------------------------- */

export function PanelPago({ requestId, monto }: { requestId: string; monto: number }) {
  const { correr, enCurso } = useAccion();

  const pagar = () =>
    correr(async () => {
      const resultado = await iniciarPago(requestId);
      if (resultado.ok) window.location.href = resultado.datos;
      return resultado;
    });

  return (
    <div className="pila">
      <div className="fila-entre">
        <span className="texto-sec">Total a pagar</span>
        <span className="monto" style={{ fontSize: "1.75rem" }}>{soles(monto)}</span>
      </div>

      <button
        type="button"
        className="btn btn-primary btn-lg btn-bloque"
        onClick={() => void pagar()}
        data-cargando={enCurso ? "true" : undefined}
        disabled={enCurso}
      >
        💳 Pagar con Mercado Pago
      </button>

      <p className="texto-xs texto-mudo centrado">
        Guardamos tu dinero hasta que confirmes el trabajo. Si el técnico no llega, lo devolvemos.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Confirmación y calificación                                                 */
/* -------------------------------------------------------------------------- */

const COMENTARIO_POR_PUNTAJE: Record<number, string> = {
  5: "¡Excelente! Lo recomendaría 🌟",
  4: "Buen trabajo 👍",
  3: "Cumplió, sin más 🙂",
  2: "Puede mejorar 😐",
  1: "No quedé conforme 🙁",
};

export function PanelConfirmacion({ requestId }: { requestId: string }) {
  const { correr, enCurso } = useAccion();
  const router = useRouter();
  const [puntaje, setPuntaje] = useState(5);
  const [comentario, setComentario] = useState("");

  const confirmar = () =>
    correr(
      async () => {
        const resultado = await confirmarServicio(requestId, puntaje, comentario.trim());
        if (resultado.ok) router.refresh();
        return resultado;
      },
      { exito: "¡Gracias! Tu calificación ayuda a toda la comunidad." }
    );

  return (
    <div className="pila">
      <p className="texto-fuerte centrado">¿Cómo estuvo el servicio?</p>

      <div className="estrellas" role="radiogroup" aria-label="Calificación del servicio">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            className="estrella"
            data-activa={n <= puntaje}
            onClick={() => setPuntaje(n)}
            role="radio"
            aria-checked={n === puntaje}
            aria-label={`${n} de 5 estrellas`}
          >
            ⭐
          </button>
        ))}
      </div>

      <p className="centrado texto-fuerte" style={{ color: "var(--color-primary-dark)" }}>
        {COMENTARIO_POR_PUNTAJE[puntaje]}
      </p>

      <div className="campo">
        <label className="etiqueta" htmlFor="comentario">
          Comentario (opcional)
        </label>
        <textarea
          id="comentario"
          className="area"
          style={{ minHeight: 88 }}
          value={comentario}
          onChange={(e) => setComentario(e.target.value.slice(0, 400))}
          placeholder="Cuéntale a otros clientes cómo fue la atención."
        />
      </div>

      <button
        type="button"
        className="btn btn-primary btn-lg btn-bloque"
        onClick={() => void confirmar()}
        data-cargando={enCurso ? "true" : undefined}
        disabled={enCurso}
      >
        ✅ Confirmar y liberar el pago
      </button>

      <p className="texto-xs texto-mudo centrado">
        Si no respondes, confirmamos automáticamente a las 24 horas.
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Cancelar / disputar                                                         */
/* -------------------------------------------------------------------------- */

export function BotonCancelar({ requestId }: { requestId: string }) {
  const { correr, enCurso } = useAccion();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");

  const cancelar = () =>
    correr(
      async () => {
        const resultado = await cancelarServicio(requestId, motivo.trim());
        if (resultado.ok) {
          setAbierto(false);
          router.refresh();
        }
        return resultado;
      },
      { exito: "Solicitud cancelada." }
    );

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAbierto(true)}>
        Cancelar solicitud
      </button>

      {abierto ? (
        <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Cancelar solicitud">
          <div className="modal">
            <h3>¿Cancelar la solicitud?</h3>
            <p className="texto-sm texto-sec mt-sm">
              Si un técnico ya la aceptó, se le avisará. Todavía no se te ha cobrado nada.
            </p>
            <div className="campo mt-md">
              <label className="etiqueta" htmlFor="motivo">Motivo (opcional)</label>
              <input
                id="motivo"
                className="entrada"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value.slice(0, 160))}
                placeholder="Ya lo resolví por mi cuenta"
              />
            </div>
            <div className="fila mt-lg" style={{ gap: "0.5rem" }}>
              <button type="button" className="btn btn-secondary crecer" onClick={() => setAbierto(false)}>
                Volver
              </button>
              <button
                type="button"
                className="btn btn-peligro crecer"
                onClick={() => void cancelar()}
                data-cargando={enCurso ? "true" : undefined}
                disabled={enCurso}
              >
                Sí, cancelar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

const TIPOS_DISPUTA = [
  { valor: "no_llego", etiqueta: "El técnico no llegó" },
  { valor: "trabajo_incompleto", etiqueta: "El trabajo quedó incompleto" },
  { valor: "cobro_extra", etiqueta: "Me pidió dinero extra" },
  { valor: "otro", etiqueta: "Otro problema" },
];

export function BotonDisputa({ requestId }: { requestId: string }) {
  const { correr, enCurso } = useAccion();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [tipo, setTipo] = useState(TIPOS_DISPUTA[0].valor);
  const [detalle, setDetalle] = useState("");

  const reportar = () =>
    correr(
      async () => {
        const resultado = await abrirDisputa(requestId, tipo, detalle);
        if (resultado.ok) {
          setAbierto(false);
          router.refresh();
        }
        return resultado;
      },
      { exito: "Recibimos tu reporte. Te contactaremos pronto." }
    );

  return (
    <>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAbierto(true)}>
        Reportar un problema
      </button>

      {abierto ? (
        <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Reportar un problema">
          <div className="modal">
            <h3>Reportar un problema</h3>
            <p className="texto-sm texto-sec mt-sm">
              Retenemos el pago mientras revisamos el caso.
            </p>

            <div className="campo mt-md">
              <label className="etiqueta" htmlFor="tipo-disputa">¿Qué ocurrió?</label>
              <select
                id="tipo-disputa"
                className="selector"
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
              >
                {TIPOS_DISPUTA.map((t) => (
                  <option key={t.valor} value={t.valor}>{t.etiqueta}</option>
                ))}
              </select>
            </div>

            <div className="campo mt-md">
              <label className="etiqueta" htmlFor="detalle-disputa">Cuéntanos los detalles</label>
              <textarea
                id="detalle-disputa"
                className="area"
                style={{ minHeight: 96 }}
                value={detalle}
                onChange={(e) => setDetalle(e.target.value.slice(0, 600))}
                placeholder="Describe qué pasó, con fechas y horas si las recuerdas."
              />
            </div>

            <div className="fila mt-lg" style={{ gap: "0.5rem" }}>
              <button type="button" className="btn btn-secondary crecer" onClick={() => setAbierto(false)}>
                Volver
              </button>
              <button
                type="button"
                className="btn btn-primary crecer"
                onClick={() => void reportar()}
                data-cargando={enCurso ? "true" : undefined}
                disabled={enCurso}
              >
                Enviar reporte
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
