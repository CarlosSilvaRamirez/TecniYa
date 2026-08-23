import { requiereTecnicoListo } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fechaCorta, soles } from "@/lib/formato";

export const metadata = { title: "Mis ganancias" };

export default async function GananciasPage() {
  const sesion = await requiereTecnicoListo();
  const supabase = await createClient();

  const [{ data: liquidaciones }, { data: ficha }, { data: trabajos }] = await Promise.all([
    supabase
      .from("payouts")
      .select("id, amount, status, jobs_count, period_start, period_end, created_at, yape_reference")
      .eq("technician_id", sesion.userId)
      .order("created_at", { ascending: false })
      .limit(24),
    supabase
      .from("technicians")
      .select("jobs_completed, rating_avg, rating_count, payout_phone")
      .eq("id", sesion.userId)
      .single(),
    supabase
      .from("jobs")
      .select("agreed_price, payments (status, technician_amount, payout_id)")
      .eq("technician_id", sesion.userId),
  ]);

  const pagos = (trabajos ?? []).flatMap((j) =>
    Array.isArray(j.payments) ? j.payments : j.payments ? [j.payments] : []
  );

  // Liberado y todavía sin agrupar en una liquidación: es lo que entra el lunes.
  const porLiquidar = pagos
    .filter((p) => p.status === "released" && !p.payout_id)
    .reduce((total, p) => total + Number(p.technician_amount), 0);

  const retenido = pagos
    .filter((p) => ["paid", "held"].includes(p.status))
    .reduce((total, p) => total + Number(p.technician_amount), 0);

  const pagadoHistorico = (liquidaciones ?? [])
    .filter((l) => l.status === "paid")
    .reduce((total, l) => total + Number(l.amount), 0);

  return (
    <div className="pantalla pila-lg">
      <header className="anim-entrada">
        <h1 className="titulo-pantalla">Mis ganancias</h1>
        <p className="texto-sec">
          Liquidamos cada lunes a tu número de Yape
          {ficha?.payout_phone ? ` (${ficha.payout_phone})` : ""}.
        </p>
      </header>

      <div className="metricas anim-entrada d-1">
        <div className="metrica">
          <span className="metrica-valor" style={{ color: "var(--color-success)" }}>
            {soles(porLiquidar)}
          </span>
          <span className="metrica-etiqueta">Listo para liquidar</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor" style={{ color: "var(--color-warning)" }}>
            {soles(retenido)}
          </span>
          <span className="metrica-etiqueta">En trabajos por confirmar</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor">{soles(pagadoHistorico)}</span>
          <span className="metrica-etiqueta">Cobrado histórico</span>
        </div>
        <div className="metrica">
          <span className="metrica-valor">{ficha?.jobs_completed ?? 0}</span>
          <span className="metrica-etiqueta">Trabajos completados</span>
        </div>
      </div>

      {ficha && ficha.rating_count > 0 ? (
        <div className="tarjeta fila-entre anim-entrada d-2">
          <div>
            <p className="texto-fuerte">Tu calificación</p>
            <p className="texto-xs texto-mudo">{ficha.rating_count} clientes te calificaron</p>
          </div>
          <span className="monto" style={{ fontSize: "1.5rem" }}>
            ⭐ {Number(ficha.rating_avg).toFixed(1)}
          </span>
        </div>
      ) : null}

      <section className="pila anim-entrada d-3">
        <h2 style={{ fontSize: "1.1rem" }}>Liquidaciones</h2>

        {(liquidaciones ?? []).length === 0 ? (
          <div className="vacio">
            <div className="vacio-icono" aria-hidden="true">🧾</div>
            <h3>Todavía sin liquidaciones</h3>
            <p>
              Cada lunes agrupamos los trabajos que el cliente ya confirmó y te transferimos el
              total.
            </p>
          </div>
        ) : (
          liquidaciones!.map((l) => (
            <div key={l.id} className="tarjeta fila-entre">
              <div className="crecer">
                <p className="texto-fuerte">{soles(l.amount)}</p>
                <p className="texto-xs texto-mudo">
                  {l.jobs_count} trabajo{l.jobs_count === 1 ? "" : "s"} ·{" "}
                  {l.period_start ? `${fechaCorta(l.period_start)} – ${fechaCorta(l.period_end)}` : fechaCorta(l.created_at)}
                </p>
                {l.yape_reference ? (
                  <p className="texto-xs texto-mudo">Ref. {l.yape_reference}</p>
                ) : null}
              </div>
              <span className={`pildora ${l.status === "paid" ? "pildora-exito" : "pildora-espera"}`}>
                {l.status === "paid" ? "Pagada" : "Pendiente"}
              </span>
            </div>
          ))
        )}
      </section>

      <div className="aviso aviso-info anim-aparecer d-4">
        <span aria-hidden="true">ℹ️</span>
        <span>
          Yasta retiene el 15 % de comisión sobre cada trabajo. El importe que ves aquí ya es neto.
        </span>
      </div>
    </div>
  );
}
