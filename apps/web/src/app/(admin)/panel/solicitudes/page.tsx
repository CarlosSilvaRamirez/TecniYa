import { createClient } from "@/lib/supabase/server";
import { presentacionEstado } from "@/lib/estados";
import { haceRato, soles } from "@/lib/formato";
import { ESTADOS_ACTIVOS } from "@yasta/shared";
import type { RequestStatus } from "@yasta/shared";

export const metadata = { title: "Panel de solicitudes" };

export default async function PanelSolicitudesPage() {
  const supabase = await createClient();

  const { data } = await supabase
    .from("service_requests")
    .select(
      `id, status, description, address, created_at, matching_round, current_search_radius_meters,
       trades (name), profiles (full_name),
       jobs (agreed_price, technicians (profiles (full_name)))`
    )
    .order("created_at", { ascending: false })
    .limit(80);

  const filas = data ?? [];
  const activas = filas.filter((s) => (ESTADOS_ACTIVOS as readonly string[]).includes(s.status));
  const atascadas = filas.filter(
    (s) => ["submitted", "matching"].includes(s.status) && s.matching_round >= 3
  );
  const facturado = filas
    .filter((s) => ["confirmed", "paid_out"].includes(s.status))
    .reduce((total, s) => {
      const j = Array.isArray(s.jobs) ? s.jobs[0] : s.jobs;
      return total + Number(j?.agreed_price ?? 0);
    }, 0);

  return (
    <div className="pantalla pantalla-ancha pila-lg">
      <header className="anim-entrada">
        <h1 className="titulo-pantalla">Solicitudes</h1>
        <p className="texto-sec">Últimas 80 solicitudes del marketplace.</p>
      </header>

      <div className="metricas anim-entrada d-1">
        <div className="metrica">
          <span className="metrica-valor">{activas.length}</span>
          <span className="metrica-etiqueta">Activas ahora</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor" style={{ color: atascadas.length ? "var(--color-danger)" : undefined }}>
            {atascadas.length}
          </span>
          <span className="metrica-etiqueta">Sin técnico tras 3 rondas</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor">{soles(facturado)}</span>
          <span className="metrica-etiqueta">Facturado (muestra)</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor">{soles(facturado * 0.15)}</span>
          <span className="metrica-etiqueta">Comisión Yasta</span>
        </div>
      </div>

      <div className="pila">
        {filas.map((s) => {
          const estado = presentacionEstado(s.status as RequestStatus);
          const trabajo = Array.isArray(s.jobs) ? s.jobs[0] : s.jobs;

          return (
            <div key={s.id} className="tarjeta">
              <div className="fila-entre" style={{ alignItems: "flex-start" }}>
                <div className="crecer">
                  <p className="texto-fuerte texto-sm">
                    {s.trades?.name} · <span className="texto-mudo">{s.profiles?.full_name}</span>
                  </p>
                  <p className="texto-xs texto-mudo">
                    #{s.id.slice(0, 8)} · {haceRato(s.created_at)} · ronda {s.matching_round} ·{" "}
                    {(s.current_search_radius_meters / 1000).toFixed(0)} km
                  </p>
                </div>
                <span className={`pildora ${estado.pildora}`}>{estado.etiqueta}</span>
              </div>

              <p className="texto-sm texto-sec mt-sm">{s.description.slice(0, 140)}</p>

              {trabajo ? (
                <p className="texto-xs texto-mudo mt-sm">
                  🔧 {trabajo.technicians?.profiles?.full_name ?? "—"} · {soles(trabajo.agreed_price)}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
