import { requiereRol } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";
import { NavInferior } from "@/components/nav-inferior";
import { createClient } from "@/lib/supabase/server";
import { ESTADOS_ACTIVOS } from "@yasta/shared";

export default async function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await requiereRol("client");
  const supabase = await createClient();

  // Servicios en marcha: el contador de la barra inferior invita a volver a ellos.
  const { count } = await supabase
    .from("service_requests")
    .select("id", { count: "exact", head: true })
    .eq("client_id", sesion.userId)
    .in("status", [...ESTADOS_ACTIVOS]);

  return (
    <>
      <CabeceraApp sesion={sesion} />
      <main id="contenido">{children}</main>
      <NavInferior rol="client" contadores={{ "/mis-servicios": count ?? 0 }} />
    </>
  );
}
