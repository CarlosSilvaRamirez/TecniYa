import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SeguimientoVivo } from "@/components/seguimiento-vivo";
import { HITOS, indiceHito, presentacionEstado } from "@/lib/estados";
import { enlaceTelefono, fechaLarga, iniciales, soles } from "@/lib/formato";
import { BotonCancelar, BotonDisputa, PanelConfirmacion, PanelPago } from "./paneles";

export const metadata = { title: "Seguimiento del servicio" };

export default async function SolicitudPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pago?: string }>;
}) {
  const { id } = await params;
  const { pago } = await searchParams;
  const supabase = await createClient();

  const { data: solicitud } = await supabase
    .from("service_requests")
    .select(
      `id, status, description, address, created_at, cancel_reason,
       estimated_price_min, estimated_price_max,
       trades (name),
       jobs (
         id, agreed_price, arrived_at, finished_at, client_confirmed_at, technician_id,
         payments (status, amount_total),
         technicians ( rating_avg, rating_count, jobs_completed, profiles (full_name, phone) )
       )`
    )
    .eq("id", id)
    .maybeSingle();

  // RLS ya limita la lectura al cliente dueño: si no hay fila, no es suya.
  if (!solicitud) notFound();

  const trabajo = Array.isArray(solicitud.jobs) ? solicitud.jobs[0] : solicitud.jobs;
  // PostgREST devuelve las relaciones anidadas como objeto o como arreglo según
  // la cardinalidad que infiera; normalizamos a lista para no repetir guardas.
  const pagos: { status: string }[] = trabajo
    ? Array.isArray(trabajo.payments)
      ? trabajo.payments
      : trabajo.payments
        ? [trabajo.payments]
        : []
    : [];
  const pagado = pagos.some((p) => ["paid", "held", "released"].includes(p.status));
  const tecnico = trabajo?.technicians;
  const perfilTecnico = tecnico?.profiles;

  const estado = presentacionEstado(solicitud.status);
  const hitoActual = indiceHito(solicitud.status);
  const telefono = enlaceTelefono(perfilTecnico?.phone);

  return (
    <div className="pantalla pila-lg">
      <SeguimientoVivo tabla="service_requests" filtro={`id=eq.${id}`} canal={`solicitud-${id}`} />

      <div>
        <Link href="/mis-servicios" className="texto-sm">← Mis servicios</Link>
      </div>

      {/* Aviso de vuelta desde Mercado Pago */}
      {pago === "exito" ? (
        <div className="aviso aviso-exito anim-entrada">
          <span aria-hidden="true">🎉</span>
          <span>
            <strong>Pago recibido.</strong> Lo retenemos hasta que confirmes el trabajo. El técnico
            ya puede ponerse en camino.
          </span>
        </div>
      ) : null}
      {pago === "fallo" ? (
        <div className="aviso aviso-peligro anim-entrada">
          <span aria-hidden="true">⚠️</span>
          <span>El pago no se completó. Puedes volver a intentarlo desde el botón de abajo.</span>
        </div>
      ) : null}
      {pago === "pendiente" ? (
        <div className="aviso aviso-alerta anim-entrada">
          <span aria-hidden="true">⏳</span>
          <span>Tu pago está en proceso. En cuanto se acredite, avisamos al técnico.</span>
        </div>
      ) : null}

      {/* Resumen de la solicitud */}
      <header className="tarjeta anim-entrada">
        <div className="fila-entre" style={{ alignItems: "flex-start" }}>
          <div>
            <span className="pildora pildora-marca">{solicitud.trades?.name ?? "Servicio"}</span>
            <h1 style={{ fontSize: "1.4rem", marginTop: "0.4rem" }}>
              Solicitud #{solicitud.id.slice(0, 8)}
            </h1>
            <p className="texto-xs texto-mudo">{fechaLarga(solicitud.created_at)}</p>
          </div>
          <span className={`pildora ${estado.pildora}`}>
            {estado.icono} {estado.etiqueta}
          </span>
        </div>

        <p className="texto-sec mt-md" style={{ fontStyle: "italic" }}>
          «{solicitud.description}»
        </p>

        <hr className="separador" />
        <p className="texto-sm texto-mudo">📍 {solicitud.address}</p>
      </header>

      {/* Línea de tiempo */}
      {!["cancelled", "expired"].includes(solicitud.status) ? (
        <section className="tarjeta anim-entrada d-1" aria-label="Avance del servicio">
          <div className="linea-tiempo">
            {HITOS.map((hito, i) => {
              const hecho = hitoActual > i;
              const activo = hitoActual === i;
              return (
                <div
                  key={hito.titulo}
                  className={`hito ${hecho ? "hito-hecho" : ""} ${activo ? "hito-activo" : ""}`}
                >
                  <span className="hito-punto" aria-hidden="true">{hecho ? "✓" : i + 1}</span>
                  <span className="hito-texto">
                    <span className="hito-titulo">{hito.titulo}</span>
                    <span className="hito-detalle">{activo ? hito.detalle : ""}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Estado: buscando técnico */}
      {["submitted", "matching"].includes(solicitud.status) ? (
        <section className="tarjeta centrado anim-entrada d-2">
          <div className="radar" aria-hidden="true">
            <div className="radar-onda" />
            <div className="radar-onda" />
            <div className="radar-onda" />
            <div className="radar-centro">📡</div>
          </div>
          <h2 style={{ fontSize: "1.25rem" }}>Buscando al técnico ideal…</h2>
          <p className="texto-sec texto-sm mt-sm">
            Estamos avisando a los profesionales verificados más cercanos. Si nadie responde,
            ampliamos la búsqueda automáticamente.
          </p>
          <div className="mt-md">
            <BotonCancelar requestId={solicitud.id} />
          </div>
        </section>
      ) : null}

      {/* Técnico asignado */}
      {tecnico && perfilTecnico && !["expired", "cancelled"].includes(solicitud.status) ? (
        <section className="tarjeta tarjeta-acento anim-entrada d-2">
          <div className="fila">
            <span className="avatar avatar-lg" aria-hidden="true">
              {iniciales(perfilTecnico.full_name)}
            </span>
            <div className="crecer">
              <p className="texto-fuerte" style={{ fontSize: "1.05rem" }}>{perfilTecnico.full_name}</p>
              <p className="texto-xs texto-mudo">
                {tecnico.rating_count > 0
                  ? `⭐ ${Number(tecnico.rating_avg).toFixed(1)} · ${tecnico.rating_count} calificaciones`
                  : "Técnico nuevo en Yasta"}
                {" · "}
                {tecnico.jobs_completed} trabajos
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span className="texto-xs texto-mudo">Acordado</span>
              <p className="monto" style={{ fontSize: "1.2rem", color: "var(--color-success)" }}>
                {soles(trabajo?.agreed_price)}
              </p>
            </div>
          </div>

          {telefono && pagado ? (
            <a href={telefono} className="btn btn-secondary btn-bloque mt-md">
              📞 Llamar al técnico
            </a>
          ) : null}
        </section>
      ) : null}

      {/* Pago pendiente */}
      {solicitud.status === "accepted" && trabajo && !pagado ? (
        <section className="tarjeta anim-entrada d-3">
          <h2 style={{ fontSize: "1.15rem" }}>💳 Confirma el pago para arrancar</h2>
          <p className="texto-sec texto-sm mt-sm">
            El técnico ya aceptó y propuso su precio. Cuando pagues, se pondrá en camino.
          </p>
          <hr className="separador" />
          <PanelPago requestId={solicitud.id} monto={Number(trabajo.agreed_price)} />
          <div className="centrado mt-sm">
            <BotonCancelar requestId={solicitud.id} />
          </div>
        </section>
      ) : null}

      {/* En marcha */}
      {["en_route", "in_progress"].includes(solicitud.status) ? (
        <section className="tarjeta anim-entrada d-3">
          <div className="aviso aviso-info">
            <span aria-hidden="true">{solicitud.status === "en_route" ? "🚗" : "🛠️"}</span>
            <span>
              {solicitud.status === "en_route"
                ? "Tu técnico va en camino. Mantén tu teléfono a la mano."
                : `El técnico está trabajando en tu domicilio${trabajo?.arrived_at ? ` desde las ${fechaLarga(trabajo.arrived_at)}` : ""}.`}
            </span>
          </div>
          <div className="centrado mt-md">
            <BotonDisputa requestId={solicitud.id} />
          </div>
        </section>
      ) : null}

      {/* Por confirmar */}
      {solicitud.status === "completed" && trabajo ? (
        <section className="tarjeta tarjeta-exito anim-entrada d-3">
          <h2 style={{ fontSize: "1.15rem" }}>🎉 El trabajo está terminado</h2>
          <p className="texto-sec texto-sm mt-sm">
            Revisa que todo esté correcto y confirma la conformidad para liberar el pago al técnico.
          </p>
          <hr className="separador" />
          <PanelConfirmacion requestId={solicitud.id} />
          <div className="centrado mt-md">
            <BotonDisputa requestId={solicitud.id} />
          </div>
        </section>
      ) : null}

      {/* Cerrado */}
      {["confirmed", "paid_out"].includes(solicitud.status) ? (
        <section className="tarjeta centrado anim-entrada d-3">
          <div style={{ fontSize: "2.5rem" }} aria-hidden="true">🌟</div>
          <h2 style={{ fontSize: "1.2rem" }}>Servicio completado</h2>
          <p className="texto-sec texto-sm mt-sm">
            Gracias por usar Yasta. Tu calificación ayuda a que los buenos técnicos reciban
            más trabajo.
          </p>
          <Link href="/solicitar" className="btn btn-primary mt-md">
            Pedir otro servicio
          </Link>
        </section>
      ) : null}

      {/* Sin técnicos */}
      {solicitud.status === "expired" ? (
        <section className="tarjeta centrado anim-entrada d-3">
          <div style={{ fontSize: "2.5rem" }} aria-hidden="true">😔</div>
          <h2 style={{ fontSize: "1.2rem" }}>No encontramos técnico disponible</h2>
          <p className="texto-sec texto-sm mt-sm">
            Ampliamos la búsqueda hasta 20 km sin respuesta. Intenta de nuevo más tarde o cambia
            la urgencia del pedido.
          </p>
          <Link href="/solicitar" className="btn btn-primary mt-md">
            Volver a intentar
          </Link>
        </section>
      ) : null}

      {/* Cancelada */}
      {solicitud.status === "cancelled" ? (
        <section className="tarjeta centrado anim-entrada d-3">
          <div style={{ fontSize: "2.5rem" }} aria-hidden="true">🚫</div>
          <h2 style={{ fontSize: "1.2rem" }}>Solicitud cancelada</h2>
          {solicitud.cancel_reason ? (
            <p className="texto-sec texto-sm mt-sm">Motivo: {solicitud.cancel_reason}</p>
          ) : null}
          <Link href="/solicitar" className="btn btn-primary mt-md">
            Pedir un servicio
          </Link>
        </section>
      ) : null}
    </div>
  );
}
