import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { presentacionTecnico } from "@/lib/estados";
import { fechaCorta } from "@/lib/formato";
import { FichaTecnico, type TecnicoEnRevision } from "./ficha-tecnico";
import type { TechStatus } from "@yasta/shared";

export const metadata = { title: "Verificar técnicos" };

export default async function VerificarPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const { estado: estadoBruto } = await searchParams;
  const estado = (["pending_review", "approved", "rejected", "suspended"] as const).includes(
    estadoBruto as TechStatus
  )
    ? (estadoBruto as TechStatus)
    : "pending_review";

  const supabase = await createClient();

  const { data } = await supabase
    .from("technicians")
    .select(
      `id, dni, bio, years_experience, coverage_radius_meters, payout_phone, base_location,
       onboarding_done, created_at, status,
       profiles!inner (full_name, phone),
       technician_trades (trades (name))`
    )
    .eq("status", estado)
    .order("created_at", { ascending: true })
    .limit(50);

  const filas = data ?? [];

  const pendientes: TecnicoEnRevision[] = filas
    .filter((t) => t.onboarding_done)
    .map((t) => ({
      id: t.id,
      nombre: t.profiles?.full_name ?? "Sin nombre",
      telefono: t.profiles?.phone ?? null,
      dni: t.dni,
      bio: t.bio,
      experiencia: t.years_experience,
      radio: t.coverage_radius_meters,
      telefonoPago: t.payout_phone,
      rubros: (t.technician_trades ?? [])
        .map((tt) => tt.trades?.name)
        .filter((n): n is string => Boolean(n)),
      desde: t.created_at,
      tieneZona: Boolean(t.base_location),
    }));

  const sinCompletar = filas.filter((t) => !t.onboarding_done);

  const PESTANAS: { valor: TechStatus; texto: string }[] = [
    { valor: "pending_review", texto: "En revisión" },
    { valor: "approved", texto: "Aprobados" },
    { valor: "rejected", texto: "Rechazados" },
    { valor: "suspended", texto: "Suspendidos" },
  ];

  return (
    <div className="pantalla pantalla-ancha pila-lg">
      <header className="anim-entrada">
        <h1 className="titulo-pantalla">Verificación de técnicos</h1>
        <p className="texto-sec">
          Solo un técnico aprobado entra al motor de matching. Revisa el DNI antes de aprobar.
        </p>
      </header>

      <div className="segmentos anim-entrada d-1" role="tablist">
        {PESTANAS.map((p) => (
          <Link
            key={p.valor}
            href={`/verificar?estado=${p.valor}`}
            className="segmento"
            role="tab"
            aria-selected={estado === p.valor}
          >
            {p.texto}
          </Link>
        ))}
      </div>

      {estado === "pending_review" ? (
        pendientes.length === 0 ? (
          <div className="vacio anim-entrada d-2">
            <div className="vacio-icono" aria-hidden="true">🎉</div>
            <h3>Cola vacía</h3>
            <p>No hay técnicos esperando verificación.</p>
          </div>
        ) : (
          <div className="pila">
            {pendientes.map((t) => (
              <FichaTecnico key={t.id} tecnico={t} />
            ))}
          </div>
        )
      ) : (
        <div className="pila">
          {filas.length === 0 ? (
            <div className="vacio">
              <div className="vacio-icono" aria-hidden="true">📭</div>
              <h3>Sin técnicos en este estado</h3>
              <p>Cambia de pestaña para ver otros.</p>
            </div>
          ) : (
            filas.map((t) => (
              <div key={t.id} className="tarjeta fila-entre">
                <div className="crecer">
                  <p className="texto-fuerte">{t.profiles?.full_name}</p>
                  <p className="texto-xs texto-mudo">
                    {t.profiles?.phone ?? "sin teléfono"} · desde {fechaCorta(t.created_at)}
                  </p>
                </div>
                <span className={`pildora ${presentacionTecnico(t.status).pildora}`}>
                  {presentacionTecnico(t.status).etiqueta}
                </span>
              </div>
            ))
          )}
        </div>
      )}

      {estado === "pending_review" && sinCompletar.length > 0 ? (
        <div className="aviso aviso-alerta anim-aparecer">
          <span aria-hidden="true">📝</span>
          <span>
            <strong>{sinCompletar.length}</strong> técnico(s) se registraron pero aún no completaron
            su perfil. No aparecen en la cola hasta que lo envíen.
          </span>
        </div>
      ) : null}
    </div>
  );
}
