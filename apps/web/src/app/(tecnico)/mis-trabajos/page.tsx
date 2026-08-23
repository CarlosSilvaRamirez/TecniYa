import Link from "next/link";
import { requiereTecnicoListo } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SeguimientoVivo } from "@/components/seguimiento-vivo";
import { presentacionEstado } from "@/lib/estados";
import { fechaCorta, soles } from "@/lib/formato";
import type { RequestStatus } from "@yasta/shared";
import { TarjetaTrabajo, type Trabajo } from "./tarjeta-trabajo";

export const metadata = { title: "Mis trabajos" };

const EN_CURSO: RequestStatus[] = ["accepted", "en_route", "in_progress", "completed"];

export default async function MisTrabajosPage() {
  const sesion = await requiereTecnicoListo();
  const supabase = await createClient();

  const { data } = await supabase
    .from("jobs")
    .select(
      `id, agreed_price, created_at,
       payments (status),
       service_requests!inner (
         id, status, description, address,
         trades (name), profiles (full_name, phone)
       )`
    )
    .eq("technician_id", sesion.userId)
    .order("created_at", { ascending: false })
    .limit(50);

  const filas = data ?? [];

  const activos: Trabajo[] = filas
    .filter((j) => EN_CURSO.includes(j.service_requests.status))
    .map((j) => {
      const pagos = Array.isArray(j.payments) ? j.payments : j.payments ? [j.payments] : [];
      return {
        requestId: j.service_requests.id,
        estado: j.service_requests.status,
        rubro: j.service_requests.trades?.name ?? "Servicio",
        descripcion: j.service_requests.description,
        direccion: j.service_requests.address,
        cliente: j.service_requests.profiles?.full_name ?? "Cliente",
        telefono: j.service_requests.profiles?.phone ?? null,
        precio: Number(j.agreed_price),
        pagado: pagos.some((p) => ["paid", "held", "released"].includes(p.status)),
      };
    });

  const cerrados = filas.filter((j) => !EN_CURSO.includes(j.service_requests.status));

  return (
    <div className="pantalla pila-lg">
      <SeguimientoVivo
        tabla="jobs"
        filtro={`technician_id=eq.${sesion.userId}`}
        canal={`trabajos-${sesion.userId}`}
      />

      <header className="anim-entrada">
        <h1 className="titulo-pantalla">Mis trabajos</h1>
        <p className="texto-sec">Marca cada paso a medida que avanzas: el cliente lo ve al instante.</p>
      </header>

      {activos.length === 0 ? (
        <div className="vacio anim-entrada d-1">
          <div className="vacio-icono" aria-hidden="true">🛠️</div>
          <h3>Sin trabajos activos</h3>
          <p>Cuando aceptes una oferta, la gestionarás desde aquí.</p>
          <Link href="/ofertas" className="btn btn-primary mt-md">
            Ver ofertas disponibles
          </Link>
        </div>
      ) : (
        <div className="pila">
          {activos.map((trabajo) => (
            <TarjetaTrabajo key={trabajo.requestId} trabajo={trabajo} />
          ))}
        </div>
      )}

      {cerrados.length > 0 ? (
        <section className="pila anim-entrada d-2">
          <h2 style={{ fontSize: "1.1rem" }}>Historial</h2>
          {cerrados.map((j) => {
            const estado = presentacionEstado(j.service_requests.status);
            return (
              <div key={j.id} className="tarjeta fila-entre">
                <div className="crecer">
                  <p className="texto-fuerte texto-sm">{j.service_requests.trades?.name}</p>
                  <p className="texto-xs texto-mudo">
                    {j.service_requests.profiles?.full_name} · {fechaCorta(j.created_at)}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className={`pildora ${estado.pildora}`}>{estado.etiqueta}</span>
                  <p className="monto texto-sm mt-sm">{soles(j.agreed_price)}</p>
                </div>
              </div>
            );
          })}
        </section>
      ) : null}
    </div>
  );
}
