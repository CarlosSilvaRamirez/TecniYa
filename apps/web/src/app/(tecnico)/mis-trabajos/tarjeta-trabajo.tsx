"use client";

import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { presentacionEstado } from "@/lib/estados";
import { enlaceTelefono, soles } from "@/lib/formato";
import type { RequestStatus } from "@yasta/shared";
import { avanzarTrabajo } from "./actions";

export type Trabajo = {
  requestId: string;
  estado: RequestStatus;
  rubro: string;
  descripcion: string;
  direccion: string;
  cliente: string;
  telefono: string | null;
  precio: number;
  pagado: boolean;
};

/** El botón grande de cada tarjeta: siempre el único paso siguiente posible. */
const SIGUIENTE: Partial<
  Record<RequestStatus, { destino: "en_route" | "in_progress" | "completed"; texto: string }>
> = {
  accepted: { destino: "en_route", texto: "🚗 Voy en camino" },
  en_route: { destino: "in_progress", texto: "📍 Llegué, empiezo el trabajo" },
  in_progress: { destino: "completed", texto: "✅ Terminé el trabajo" },
};

export function TarjetaTrabajo({ trabajo }: { trabajo: Trabajo }) {
  const { correr, enCurso } = useAccion();
  const router = useRouter();

  const estado = presentacionEstado(trabajo.estado);
  const paso = SIGUIENTE[trabajo.estado];
  const tel = enlaceTelefono(trabajo.telefono);
  const bloqueadoPorPago = trabajo.estado === "accepted" && !trabajo.pagado;

  const avanzar = () => {
    if (!paso) return;
    return correr(
      async () => {
        const resultado = await avanzarTrabajo(trabajo.requestId, paso.destino);
        if (resultado.ok) router.refresh();
        return resultado;
      },
      { exito: "Estado actualizado. El cliente ya lo ve." }
    );
  };

  return (
    <article className="tarjeta anim-entrada">
      <div className="fila-entre" style={{ alignItems: "flex-start" }}>
        <div className="crecer">
          <span className="pildora pildora-marca">{trabajo.rubro}</span>
          <p className="texto-fuerte mt-sm" style={{ fontSize: "1.05rem" }}>{trabajo.cliente}</p>
        </div>
        <span className={`pildora ${estado.pildora}`}>{estado.etiqueta}</span>
      </div>

      <p className="texto-sec texto-sm mt-sm" style={{ fontStyle: "italic" }}>
        «{trabajo.descripcion}»
      </p>

      <div
        className="mt-md texto-sm pila-sm"
        style={{
          padding: "0.75rem 1rem",
          background: "var(--color-surface-sunken)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <span>📍 {trabajo.direccion}</span>
        <span className="fila-entre">
          <span>Acordado</span>
          <span className="monto" style={{ color: "var(--color-success)" }}>{soles(trabajo.precio)}</span>
        </span>
      </div>

      {/* Contacto: solo tiene sentido cuando el trabajo está pagado y activo. */}
      {tel && trabajo.pagado && trabajo.estado !== "completed" ? (
        <a href={tel} className="btn btn-secondary btn-bloque mt-md">
          📞 Llamar al cliente
        </a>
      ) : null}

      {bloqueadoPorPago ? (
        <div className="aviso aviso-alerta mt-md">
          <span aria-hidden="true">⏳</span>
          <span>
            Esperando que el cliente complete el pago. En cuanto se acredite podrás salir.
          </span>
        </div>
      ) : null}

      {paso && !bloqueadoPorPago ? (
        <button
          type="button"
          className="btn btn-primary btn-lg btn-bloque mt-md"
          onClick={() => void avanzar()}
          data-cargando={enCurso ? "true" : undefined}
          disabled={enCurso}
        >
          {paso.texto}
        </button>
      ) : null}

      {trabajo.estado === "completed" ? (
        <div className="aviso aviso-info mt-md">
          <span aria-hidden="true">⌛</span>
          <span>
            El cliente está confirmando. Si no responde, se confirma solo a las 24 h y el monto
            entra a tu próxima liquidación.
          </span>
        </div>
      ) : null}
    </article>
  );
}
