import Link from "next/link";
import { obtenerFichaTecnico, requiereTecnicoListo } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SeguimientoVivo } from "@/components/seguimiento-vivo";
import { primerNombre } from "@/lib/formato";
import { TarjetaOferta, type Oferta } from "./tarjeta-oferta";
import { InterruptorDisponibilidad } from "./interruptor-disponibilidad";

export const metadata = { title: "Ofertas de trabajo" };

export default async function OfertasPage() {
  const sesion = await requiereTecnicoListo();
  const ficha = await obtenerFichaTecnico();
  const supabase = await createClient();

  const { data } = await supabase
    .from("request_offers")
    .select(
      `id, expires_at,
       service_requests!inner (
         description, address, urgency, estimated_price_min, estimated_price_max,
         trades (name), profiles (full_name)
       )`
    )
    .eq("technician_id", sesion.userId)
    .eq("status", "sent")
    .gt("expires_at", new Date().toISOString())
    .order("expires_at", { ascending: true });

  const ofertas: Oferta[] = (data ?? []).map((o) => {
    const solicitud = o.service_requests;
    return {
      id: o.id,
      expires_at: o.expires_at,
      rubro: solicitud?.trades?.name ?? "Servicio",
      descripcion: solicitud?.description ?? "",
      direccion: solicitud?.address ?? "",
      urgencia: solicitud?.urgency ?? null,
      cliente: solicitud?.profiles?.full_name ?? "Cliente",
      precioMin: solicitud?.estimated_price_min ?? null,
      precioMax: solicitud?.estimated_price_max ?? null,
    };
  });

  const enRevision = ficha?.status === "pending_review";
  const rechazado = ficha?.status === "rejected";
  const suspendido = ficha?.status === "suspended";

  return (
    <div className="pantalla pila-lg">
      <SeguimientoVivo
        tabla="request_offers"
        filtro={`technician_id=eq.${sesion.userId}`}
        canal={`ofertas-${sesion.userId}`}
      />

      <header className="fila-entre anim-entrada" style={{ alignItems: "flex-start" }}>
        <div>
          <h1 className="titulo-pantalla">Ofertas</h1>
          <p className="texto-sec">
            Hola {primerNombre(sesion.fullName)}, estas son las solicitudes cerca de tu zona.
          </p>
        </div>
      </header>

      {/* Estado de la cuenta */}
      {enRevision ? (
        <div className="aviso aviso-alerta anim-entrada d-1">
          <span aria-hidden="true">⏳</span>
          <span>
            <strong>Tu cuenta está en revisión.</strong> En cuanto un administrador verifique tu
            identidad empezarás a recibir solicitudes. Suele tomar menos de 24 horas.
          </span>
        </div>
      ) : null}

      {rechazado ? (
        <div className="aviso aviso-peligro anim-entrada d-1">
          <span aria-hidden="true">⚠️</span>
          <span>
            <strong>Tu verificación no fue aprobada.</strong>{" "}
            {ficha?.rejectionReason ?? "Revisa tus datos y vuelve a enviarlos."}{" "}
            <Link href="/onboarding?editar=1">Corregir mi perfil</Link>
          </span>
        </div>
      ) : null}

      {suspendido ? (
        <div className="aviso aviso-peligro anim-entrada d-1">
          <span aria-hidden="true">⛔</span>
          <span>Tu cuenta está suspendida. Escríbenos para revisar tu caso.</span>
        </div>
      ) : null}

      {ficha?.status === "approved" ? (
        <InterruptorDisponibilidad inicial={ficha.isAvailable} />
      ) : null}

      {ofertas.length === 0 ? (
        <div className="vacio anim-entrada d-2">
          <div className="vacio-icono" aria-hidden="true">📡</div>
          <h3>Sin ofertas ahora mismo</h3>
          <p>
            Esta pantalla se actualiza sola. Cuando un cliente cercano pida tu rubro, la verás
            aparecer aquí y te avisaremos.
          </p>
        </div>
      ) : (
        <div className="pila">
          {ofertas.map((oferta) => (
            <TarjetaOferta key={oferta.id} oferta={oferta} />
          ))}
        </div>
      )}
    </div>
  );
}
