import Link from "next/link";
import { obtenerSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { presentacionEstado, estadoEsVivo } from "@/lib/estados";
import { haceRato, soles } from "@/lib/formato";
import { ESTADOS_ACTIVOS } from "@yasta/shared";
import type { RequestStatus } from "@yasta/shared";

export const metadata = { title: "Mis servicios" };

type Filtro = "activos" | "historial";

export default async function MisServiciosPage({
  searchParams,
}: {
  searchParams: Promise<{ filtro?: string }>;
}) {
  const { filtro: filtroBruto } = await searchParams;
  const filtro: Filtro = filtroBruto === "historial" ? "historial" : "activos";

  const sesion = await obtenerSesion();
  const supabase = await createClient();

  const { data: solicitudes } = await supabase
    .from("service_requests")
    .select("id, status, description, created_at, trades (name), jobs (agreed_price)")
    .eq("client_id", sesion!.userId)
    .order("created_at", { ascending: false })
    .limit(60);

  const todas = solicitudes ?? [];
  const activos = todas.filter((s) => (ESTADOS_ACTIVOS as readonly string[]).includes(s.status));
  const historial = todas.filter((s) => !(ESTADOS_ACTIVOS as readonly string[]).includes(s.status));
  const lista = filtro === "activos" ? activos : historial;

  return (
    <div className="pantalla pila-lg">
      <header className="anim-entrada">
        <h1 className="titulo-pantalla">Mis servicios</h1>
        <p className="texto-sec">Todo lo que has pedido en Yasta, con su estado al día.</p>
      </header>

      <div className="segmentos anim-entrada d-1" role="tablist">
        <Link
          href="/mis-servicios?filtro=activos"
          className="segmento"
          role="tab"
          aria-selected={filtro === "activos"}
        >
          En curso {activos.length > 0 ? `(${activos.length})` : ""}
        </Link>
        <Link
          href="/mis-servicios?filtro=historial"
          className="segmento"
          role="tab"
          aria-selected={filtro === "historial"}
        >
          Historial {historial.length > 0 ? `(${historial.length})` : ""}
        </Link>
      </div>

      {lista.length === 0 ? (
        <div className="vacio anim-entrada d-2">
          <div className="vacio-icono" aria-hidden="true">
            {filtro === "activos" ? "🛋️" : "📭"}
          </div>
          <h3>{filtro === "activos" ? "Nada en curso ahora" : "Todavía sin historial"}</h3>
          <p>
            {filtro === "activos"
              ? "Cuando pidas un servicio lo verás aquí, con seguimiento en vivo."
              : "Los servicios que completes aparecerán en esta pestaña."}
          </p>
          <Link href="/solicitar" className="btn btn-primary mt-md">
            Solicitar un técnico
          </Link>
        </div>
      ) : (
        <div className="pila">
          {lista.map((s, i) => {
            const estado = presentacionEstado(s.status as RequestStatus);
            const trabajo = Array.isArray(s.jobs) ? s.jobs[0] : s.jobs;

            return (
              <Link
                key={s.id}
                href={`/solicitudes/${s.id}`}
                className={`tarjeta tarjeta-interactiva anim-entrada d-${Math.min(i + 1, 5)}`}
              >
                <div className="fila-entre" style={{ alignItems: "flex-start" }}>
                  <div className="crecer">
                    <p className="texto-fuerte">{s.trades?.name ?? "Servicio"}</p>
                    <p className="texto-xs texto-mudo">{haceRato(s.created_at)}</p>
                  </div>
                  <span
                    className={`pildora ${estado.pildora} ${estadoEsVivo(s.status as RequestStatus) ? "pildora-punto" : ""}`}
                  >
                    {estado.etiqueta}
                  </span>
                </div>

                <p
                  className="texto-sm texto-sec mt-sm"
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {s.description}
                </p>

                {trabajo ? (
                  <p className="monto texto-sm mt-sm" style={{ color: "var(--color-success)" }}>
                    {soles(trabajo.agreed_price)}
                  </p>
                ) : null}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
