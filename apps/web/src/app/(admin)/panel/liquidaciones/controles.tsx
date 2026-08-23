"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { generarLiquidaciones, marcarLiquidacionPagada } from "../../actions";

export function BotonGenerar() {
  const { correr, enCurso } = useAccion();
  const router = useRouter();

  const generar = () =>
    correr(async () => {
      const resultado = await generarLiquidaciones();
      if (resultado.ok) router.refresh();
      return resultado;
    }, { exito: "Liquidaciones generadas." });

  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={() => void generar()}
      data-cargando={enCurso ? "true" : undefined}
      disabled={enCurso}
    >
      🧾 Cerrar periodo y generar
    </button>
  );
}

export function MarcarPagada({ payoutId }: { payoutId: string }) {
  const { correr, enCurso } = useAccion();
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [referencia, setReferencia] = useState("");

  const marcar = () =>
    correr(
      async () => {
        const resultado = await marcarLiquidacionPagada(payoutId, referencia);
        if (resultado.ok) {
          setAbierto(false);
          router.refresh();
        }
        return resultado;
      },
      { exito: "Liquidación marcada como pagada." }
    );

  return (
    <>
      <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAbierto(true)}>
        Marcar pagada
      </button>

      {abierto ? (
        <div className="modal-fondo" role="dialog" aria-modal="true" aria-label="Marcar liquidación como pagada">
          <div className="modal">
            <h3>Confirmar transferencia</h3>
            <p className="texto-sm texto-sec mt-sm">
              Anota el código de la operación de Yape/Plin. Queda como respaldo del pago.
            </p>
            <div className="campo mt-md">
              <label className="etiqueta" htmlFor={`ref-${payoutId}`}>Referencia</label>
              <input
                id={`ref-${payoutId}`}
                className="entrada"
                value={referencia}
                onChange={(e) => setReferencia(e.target.value.slice(0, 60))}
                placeholder="YAPE-00123456"
                autoFocus
              />
            </div>
            <div className="fila mt-lg" style={{ gap: "0.5rem" }}>
              <button type="button" className="btn btn-secondary crecer" onClick={() => setAbierto(false)}>
                Volver
              </button>
              <button
                type="button"
                className="btn btn-primary crecer"
                onClick={() => void marcar()}
                data-cargando={enCurso ? "true" : undefined}
                disabled={enCurso || !referencia.trim()}
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
