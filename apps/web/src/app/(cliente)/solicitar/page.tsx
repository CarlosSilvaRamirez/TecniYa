import Link from "next/link";
import { obtenerSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { primerNombre } from "@/lib/formato";
import { presentacionEstado } from "@/lib/estados";
import { ESTADOS_ACTIVOS } from "@yasta/shared";
import { FormularioSolicitud } from "./formulario-solicitud";

export const metadata = { title: "Solicitar un servicio" };

export default async function SolicitarPage() {
  const sesion = await obtenerSesion();
  const supabase = await createClient();

  const [{ data: rubros }, { data: activa }] = await Promise.all([
    supabase
      .from("trades")
      .select("id, name, description, price_range_min, price_range_max")
      .order("name"),
    supabase
      .from("service_requests")
      .select("id, status, trades (name)")
      .eq("client_id", sesion!.userId)
      .in("status", [...ESTADOS_ACTIVOS])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <div className="pantalla pila-lg">
      <header className="anim-entrada">
        <span className="pildora pildora-marca">⚡ Conexión inmediata</span>
        <h1 className="titulo-pantalla mt-sm equilibrado">
          Hola {primerNombre(sesion?.fullName)}, ¿en qué te ayudamos?
        </h1>
        <p className="texto-sec">
          Te conectamos con el técnico verificado más cercano. Pagas solo cuando
          uno acepta y el dinero queda retenido hasta que confirmes el trabajo.
        </p>
      </header>

      {/* Si ya hay un servicio en marcha, lo primero es volver a él. */}
      {activa ? (
        <Link href={`/solicitudes/${activa.id}`} className="tarjeta tarjeta-acento tarjeta-interactiva anim-entrada d-1">
          <div className="fila-entre">
            <div>
              <p className="texto-xs texto-mudo texto-fuerte">SERVICIO EN CURSO</p>
              <p className="texto-fuerte">{activa.trades?.name ?? "Servicio"}</p>
            </div>
            <span className={`pildora ${presentacionEstado(activa.status).pildora}`}>
              {presentacionEstado(activa.status).icono} {presentacionEstado(activa.status).etiqueta}
            </span>
          </div>
          <p className="texto-sm texto-sec mt-sm">Toca para ver el seguimiento en vivo →</p>
        </Link>
      ) : null}

      <div className="tarjeta anim-entrada d-2">
        <FormularioSolicitud rubros={rubros ?? []} />
      </div>

      <div className="rejilla anim-aparecer d-3">
        {[
          { icono: "🛡️", titulo: "Pago protegido", texto: "Retenemos el dinero hasta que confirmes." },
          { icono: "🪪", titulo: "Técnicos verificados", texto: "Revisamos el DNI de cada técnico." },
          { icono: "⭐", titulo: "Calificaciones reales", texto: "Solo califica quien contrató el servicio." },
        ].map((v) => (
          <div key={v.titulo} className="tarjeta">
            <span style={{ fontSize: "1.5rem" }} aria-hidden="true">{v.icono}</span>
            <p className="texto-fuerte mt-sm">{v.titulo}</p>
            <p className="texto-sm texto-mudo">{v.texto}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
