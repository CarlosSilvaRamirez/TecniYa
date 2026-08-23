import { redirect } from "next/navigation";
import { obtenerSesion } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { primerNombre } from "@/lib/formato";
import { FormularioOnboarding } from "./formulario-onboarding";

export const metadata = { title: "Completa tu perfil de técnico" };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ editar?: string }>;
}) {
  const { editar } = await searchParams;
  const sesion = await obtenerSesion();
  const supabase = await createClient();

  const [{ data: rubros }, { data: ficha }, { data: misRubros }] = await Promise.all([
    supabase.from("trades").select("id, name").order("name"),
    supabase
      .from("technicians")
      .select("bio, years_experience, dni, payout_phone, coverage_radius_meters, onboarding_done")
      .eq("id", sesion!.userId)
      .single(),
    supabase.from("technician_trades").select("trade_id").eq("technician_id", sesion!.userId),
  ]);

  // Con el perfil ya enviado, esta pantalla solo se abre a propósito.
  if (ficha?.onboarding_done && editar !== "1") redirect("/ofertas");

  return (
    <div className="pantalla pila-lg">
      <header className="anim-entrada">
        <span className="pildora pildora-marca">🔧 Perfil de técnico</span>
        <h1 className="titulo-pantalla mt-sm equilibrado">
          {ficha?.onboarding_done
            ? "Actualiza tu perfil"
            : `Bienvenido, ${primerNombre(sesion?.fullName)}`}
        </h1>
        <p className="texto-sec">
          Tres pasos y quedas listo para recibir trabajos. Toma menos de dos minutos.
        </p>
      </header>

      <div className="tarjeta anim-entrada d-1">
        <FormularioOnboarding
          rubros={rubros ?? []}
          inicial={{
            bio: ficha?.bio ?? "",
            experiencia: ficha?.years_experience ?? 0,
            dni: ficha?.dni ?? "",
            telefonoPago: ficha?.payout_phone ?? "",
            radio: ficha?.coverage_radius_meters ?? 5000,
            rubros: (misRubros ?? []).map((r) => r.trade_id),
          }}
        />
      </div>
    </div>
  );
}
