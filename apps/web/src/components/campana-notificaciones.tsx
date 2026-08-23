"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { NOTIFICACION_COPYS } from "@yasta/shared";
import { haceRato } from "@/lib/formato";
import { useTostadas } from "./tostadas";

type Aviso = {
  id: string;
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
  read_at: string | null;
};

/** A dónde lleva cada aviso según quién lo recibe. */
function destino(tipo: string, requestId: string | undefined, esCliente: boolean): string | null {
  if (esCliente) return requestId ? `/solicitudes/${requestId}` : null;
  if (tipo === "oferta_recibida") return "/ofertas";
  if (tipo.startsWith("liquidacion")) return "/ganancias";
  if (tipo === "tecnico_aprobado" || tipo === "tecnico_rechazado") return "/cuenta";
  return requestId ? "/mis-trabajos" : null;
}

/**
 * Campana con las últimas notificaciones. Escucha Realtime, así que un técnico
 * con la pantalla abierta ve la oferta entrar sin recargar.
 */
export function CampanaNotificaciones({
  usuarioId,
  esCliente,
}: {
  usuarioId: string;
  esCliente: boolean;
}) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { avisar } = useTostadas();

  const sinLeer = avisos.filter((a) => !a.read_at).length;

  useEffect(() => {
    const supabase = createClient();
    let vivo = true;

    const cargar = async () => {
      const { data } = await supabase
        .from("notifications")
        .select("id, type, payload, created_at, read_at")
        .eq("recipient_id", usuarioId)
        .order("created_at", { ascending: false })
        .limit(15);
      if (vivo && data) setAvisos(data as Aviso[]);
    };

    void cargar();

    const canal = supabase
      .channel(`avisos-${usuarioId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${usuarioId}`,
        },
        (mensaje) => {
          const nuevo = mensaje.new as Aviso;
          setAvisos((previos) => [nuevo, ...previos].slice(0, 15));
          avisar(NOTIFICACION_COPYS[nuevo.type]?.titulo ?? "Tienes un aviso nuevo", "info");
          // El listado de fondo puede haber cambiado (nueva oferta, nuevo estado).
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      vivo = false;
      void supabase.removeChannel(canal);
    };
  }, [usuarioId, avisar, router]);

  // Cerrar al hacer clic fuera o con Escape.
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) setAbierto(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  const abrir = async () => {
    const siguiente = !abierto;
    setAbierto(siguiente);
    if (siguiente && sinLeer > 0) {
      const supabase = createClient();
      await supabase.rpc("marcar_notificaciones_leidas", {});
      setAvisos((previos) => previos.map((a) => ({ ...a, read_at: a.read_at ?? new Date().toISOString() })));
    }
  };

  return (
    <div ref={contenedor} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => void abrir()}
        className="btn btn-ghost btn-sm"
        style={{ padding: "0.4rem", minHeight: 38, width: 38, borderRadius: "50%", position: "relative" }}
        aria-label={sinLeer > 0 ? `Notificaciones, ${sinLeer} sin leer` : "Notificaciones"}
        aria-expanded={abierto}
      >
        <span aria-hidden="true">🔔</span>
        {sinLeer > 0 ? (
          <span className="contador" style={{ top: 2, left: "auto", right: 2 }}>
            {sinLeer > 9 ? "9+" : sinLeer}
          </span>
        ) : null}
      </button>

      {abierto ? (
        <div className="menu-panel" style={{ width: "min(340px, calc(100vw - 2rem))" }}>
          <p className="texto-xs texto-mudo texto-fuerte" style={{ padding: "0.4rem 0.75rem" }}>
            NOTIFICACIONES
          </p>

          {avisos.length === 0 ? (
            <p className="texto-sm texto-mudo" style={{ padding: "0.75rem" }}>
              Todavía no tienes avisos.
            </p>
          ) : (
            <div style={{ maxHeight: 340, overflowY: "auto" }}>
              {avisos.map((aviso) => {
                const copy = NOTIFICACION_COPYS[aviso.type] ?? { icono: "•", titulo: aviso.type };
                const requestId = aviso.payload?.request_id as string | undefined;
                const ruta = destino(aviso.type, requestId, esCliente);
                const contenido = (
                  <>
                    <span aria-hidden="true" style={{ fontSize: "1.1rem" }}>{copy.icono}</span>
                    <span className="crecer">
                      <span style={{ display: "block", lineHeight: 1.3 }}>{copy.titulo}</span>
                      <span className="texto-xs texto-mudo">{haceRato(aviso.created_at)}</span>
                    </span>
                  </>
                );

                return ruta ? (
                  <Link
                    key={aviso.id}
                    href={ruta}
                    className="menu-item"
                    onClick={() => setAbierto(false)}
                  >
                    {contenido}
                  </Link>
                ) : (
                  <div key={aviso.id} className="menu-item" style={{ cursor: "default" }}>
                    {contenido}
                  </div>
                );
              })}
            </div>
          )}

          <Link href="/notificaciones" className="menu-item" onClick={() => setAbierto(false)}>
            <span aria-hidden="true">📜</span> Ver todas
          </Link>
        </div>
      ) : null}
    </div>
  );
}
