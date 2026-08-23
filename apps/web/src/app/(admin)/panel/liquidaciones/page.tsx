import { createClient } from "@/lib/supabase/server";
import { fechaCorta, soles } from "@/lib/formato";
import { BotonGenerar, MarcarPagada } from "./controles";

export const metadata = { title: "Liquidaciones" };

export default async function LiquidacionesPage() {
  const supabase = await createClient();

  const { data: liquidaciones } = await supabase
    .from("payouts")
    .select(
      `id, amount, status, jobs_count, period_start, period_end, created_at, yape_reference,
       technicians (payout_phone, profiles (full_name, phone))`
    )
    .order("created_at", { ascending: false })
    .limit(60);

  const filas = liquidaciones ?? [];
  const pendientes = filas.filter((l) => l.status === "pending");
  const totalPendiente = pendientes.reduce((t, l) => t + Number(l.amount), 0);

  return (
    <div className="pantalla pantalla-ancha pila-lg">
      <header className="fila-entre anim-entrada" style={{ alignItems: "flex-start", flexWrap: "wrap" }}>
        <div>
          <h1 className="titulo-pantalla">Liquidaciones</h1>
          <p className="texto-sec">
            Agrupa los pagos liberados y transfiérelos por Yape. El cron lo hace los lunes a las 10.
          </p>
        </div>
        <BotonGenerar />
      </header>

      <div className="metricas anim-entrada d-1">
        <div className="metrica">
          <span className="metrica-valor" style={{ color: "var(--color-warning)" }}>
            {soles(totalPendiente)}
          </span>
          <span className="metrica-etiqueta">Por transferir</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor">{pendientes.length}</span>
          <span className="metrica-etiqueta">Técnicos por pagar</span>
        </div>
      </div>

      {filas.length === 0 ? (
        <div className="vacio anim-entrada d-2">
          <div className="vacio-icono" aria-hidden="true">💸</div>
          <h3>Sin liquidaciones</h3>
          <p>Se generan a partir de los trabajos que el cliente ya confirmó.</p>
        </div>
      ) : (
        <div className="pila">
          {filas.map((l) => (
            <div key={l.id} className="tarjeta fila-entre" style={{ flexWrap: "wrap" }}>
              <div className="crecer">
                <p className="texto-fuerte">{l.technicians?.profiles?.full_name ?? "Técnico"}</p>
                <p className="texto-xs texto-mudo">
                  Yape: {l.technicians?.payout_phone ?? l.technicians?.profiles?.phone ?? "—"} ·{" "}
                  {l.jobs_count} trabajo{l.jobs_count === 1 ? "" : "s"}
                </p>
                <p className="texto-xs texto-mudo">
                  {l.period_start
                    ? `${fechaCorta(l.period_start)} – ${fechaCorta(l.period_end)}`
                    : fechaCorta(l.created_at)}
                  {l.yape_reference ? ` · Ref. ${l.yape_reference}` : ""}
                </p>
              </div>

              <div className="fila" style={{ gap: "0.75rem" }}>
                <span className="monto" style={{ fontSize: "1.15rem" }}>{soles(l.amount)}</span>
                {l.status === "pending" ? (
                  <MarcarPagada payoutId={l.id} />
                ) : (
                  <span className="pildora pildora-exito">Pagada</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
