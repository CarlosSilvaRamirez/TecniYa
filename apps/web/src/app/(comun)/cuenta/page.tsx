import Link from "next/link";
import { requiereSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cerrarSesion } from "@/app/auth/actions";
import { presentacionTecnico } from "@/lib/estados";
import { distancia, iniciales } from "@/lib/formato";
import { NOMBRE_ROL } from "@/lib/navegacion";

export const metadata = { title: "Mi cuenta" };

export default async function CuentaPage() {
  const sesion = await requiereSesion();
  const supabase = await createClient();

  const { data: perfil } = await supabase
    .from("profiles")
    .select("full_name, phone, created_at")
    .eq("id", sesion.userId)
    .single();

  const { data: ficha } =
    sesion.role === "technician"
      ? await supabase
          .from("technicians")
          .select(
            `status, is_available, coverage_radius_meters, years_experience, bio,
             rating_avg, rating_count, jobs_completed, payout_phone, rejection_reason,
             technician_trades (trades (name))`
          )
          .eq("id", sesion.userId)
          .single()
      : { data: null };

  return (
    <div className="pantalla pila-lg">
      <header className="tarjeta fila anim-entrada">
        <span className="avatar avatar-lg" aria-hidden="true">{iniciales(sesion.fullName)}</span>
        <div className="crecer">
          <h1 style={{ fontSize: "1.3rem" }}>{sesion.fullName}</h1>
          <p className="texto-xs texto-mudo">
            {NOMBRE_ROL[sesion.role]} · {sesion.email}
          </p>
          {perfil?.phone ? <p className="texto-xs texto-mudo">📱 {perfil.phone}</p> : null}
        </div>
      </header>

      {/* Ficha del técnico */}
      {ficha ? (
        <section className="pila anim-entrada d-1">
          <div className="tarjeta">
            <div className="fila-entre">
              <div>
                <p className="texto-fuerte">Estado de verificación</p>
                <p className="texto-xs texto-mudo">
                  {ficha.status === "approved"
                    ? ficha.is_available
                      ? "Estás recibiendo trabajos"
                      : "Aprobado, pero marcado como no disponible"
                    : "Solo los técnicos aprobados reciben ofertas"}
                </p>
              </div>
              <span className={`pildora ${presentacionTecnico(ficha.status).pildora}`}>
                {presentacionTecnico(ficha.status).icono} {presentacionTecnico(ficha.status).etiqueta}
              </span>
            </div>

            {ficha.rejection_reason ? (
              <div className="aviso aviso-peligro mt-md">
                <span aria-hidden="true">⚠️</span>
                <span>{ficha.rejection_reason}</span>
              </div>
            ) : null}
          </div>

          <div className="metricas">
            <div className="metrica">
              <span className="metrica-valor">
                {ficha.rating_count > 0 ? `⭐ ${Number(ficha.rating_avg).toFixed(1)}` : "—"}
              </span>
              <span className="metrica-etiqueta">Calificación</span>
            </div>
            <div className="metrica">
              <span className="metrica-valor">{ficha.jobs_completed}</span>
              <span className="metrica-etiqueta">Trabajos</span>
            </div>
            <div className="metrica">
              <span className="metrica-valor">{distancia(ficha.coverage_radius_meters)}</span>
              <span className="metrica-etiqueta">Cobertura</span>
            </div>
            <div className="metrica">
              <span className="metrica-valor">{ficha.years_experience}</span>
              <span className="metrica-etiqueta">Años de oficio</span>
            </div>
          </div>

          <div className="tarjeta">
            <p className="texto-fuerte">Mis rubros</p>
            <div className="fila mt-sm" style={{ flexWrap: "wrap", gap: "0.35rem" }}>
              {(ficha.technician_trades ?? []).map((tt, i) => (
                <span key={i} className="pildora pildora-neutra">{tt.trades?.name}</span>
              ))}
              {(ficha.technician_trades ?? []).length === 0 ? (
                <span className="texto-sm texto-mudo">Sin rubros configurados.</span>
              ) : null}
            </div>

            {ficha.bio ? (
              <p className="texto-sm texto-sec mt-md" style={{ fontStyle: "italic" }}>«{ficha.bio}»</p>
            ) : null}

            <Link href="/onboarding?editar=1" className="btn btn-secondary btn-bloque mt-md">
              ✏️ Editar mi perfil de técnico
            </Link>
          </div>
        </section>
      ) : null}

      {/* Enlaces útiles */}
      <section className="tarjeta pila-sm anim-entrada d-2">
        <Link href="/notificaciones" className="menu-item">
          <span aria-hidden="true">🔔</span> Notificaciones
        </Link>
        {sesion.role === "client" ? (
          <Link href="/mis-servicios" className="menu-item">
            <span aria-hidden="true">🧾</span> Mis servicios
          </Link>
        ) : null}
        {sesion.role === "technician" ? (
          <Link href="/ganancias" className="menu-item">
            <span aria-hidden="true">💰</span> Mis ganancias
          </Link>
        ) : null}
      </section>

      <form action={cerrarSesion} className="anim-entrada d-3">
        <button type="submit" className="btn btn-peligro btn-bloque">
          Cerrar sesión
        </button>
      </form>

      <p className="texto-xs texto-mudo centrado">
        Yasta · Piura, Perú · Miembro desde{" "}
        {perfil?.created_at ? new Date(perfil.created_at).getFullYear() : "2026"}
      </p>
    </div>
  );
}
