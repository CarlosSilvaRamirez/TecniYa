import Link from "next/link";
import { requiereSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { NOTIFICACION_COPYS } from "@yasta/shared";
import { haceRato } from "@/lib/formato";

export const metadata = { title: "Notificaciones" };

export default async function NotificacionesPage() {
  const sesion = await requiereSesion();
  const supabase = await createClient();

  const { data } = await supabase
    .from("notifications")
    .select("id, type, payload, created_at, read_at")
    .eq("recipient_id", sesion.userId)
    .order("created_at", { ascending: false })
    .limit(80);

  const avisos = data ?? [];
  const esCliente = sesion.role === "client";

  return (
    <div className="pantalla pila-lg">
      <header className="anim-entrada">
        <h1 className="titulo-pantalla">Notificaciones</h1>
        <p className="texto-sec">Todo lo que pasó con tus servicios, en orden.</p>
      </header>

      {avisos.length === 0 ? (
        <div className="vacio anim-entrada d-1">
          <div className="vacio-icono" aria-hidden="true">🔔</div>
          <h3>Sin novedades</h3>
          <p>Aquí verás los avisos de tus servicios en cuanto ocurran.</p>
        </div>
      ) : (
        <div className="pila">
          {avisos.map((aviso) => {
            const copy = NOTIFICACION_COPYS[aviso.type] ?? { icono: "•", titulo: aviso.type };
            const payload = (aviso.payload ?? {}) as Record<string, unknown>;
            const requestId = payload.request_id as string | undefined;
            const sinLeer = !aviso.read_at;

            const cuerpo = (
              <>
                <span style={{ fontSize: "1.4rem" }} aria-hidden="true">{copy.icono}</span>
                <span className="crecer">
                  <span className="texto-fuerte" style={{ display: "block" }}>{copy.titulo}</span>
                  <span className="texto-xs texto-mudo">{haceRato(aviso.created_at)}</span>
                </span>
                {sinLeer ? (
                  <span
                    aria-label="Sin leer"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: "var(--color-primary)",
                      flexShrink: 0,
                    }}
                  />
                ) : null}
              </>
            );

            const clases = `tarjeta fila ${sinLeer ? "tarjeta-acento" : ""}`;

            return esCliente && requestId ? (
              <Link key={aviso.id} href={`/solicitudes/${requestId}`} className={`${clases} tarjeta-interactiva`}>
                {cuerpo}
              </Link>
            ) : (
              <div key={aviso.id} className={clases}>
                {cuerpo}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
