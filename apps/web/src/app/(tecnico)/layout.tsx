import { requiereRol } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";
import { NavInferior } from "@/components/nav-inferior";
import { createClient } from "@/lib/supabase/server";

export default async function TecnicoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await requiereRol("technician");
  const supabase = await createClient();

  // Ofertas vivas: es el número que el técnico quiere ver siempre.
  const { count } = await supabase
    .from("request_offers")
    .select("id", { count: "exact", head: true })
    .eq("technician_id", sesion.userId)
    .eq("status", "sent")
    .gt("expires_at", new Date().toISOString());

  return (
    <>
      <CabeceraApp sesion={sesion} />
      <main id="contenido">{children}</main>
      <NavInferior rol="technician" contadores={{ "/ofertas": count ?? 0 }} />
    </>
  );
}
