import { requiereRol } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";
import { NavInferior } from "@/components/nav-inferior";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await requiereRol("admin");
  const supabase = await createClient();

  const { count } = await supabase
    .from("technicians")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending_review")
    .eq("onboarding_done", true);

  return (
    <>
      <CabeceraApp sesion={sesion} />
      <main id="contenido">{children}</main>
      <NavInferior rol="admin" contadores={{ "/verificar": count ?? 0 }} />
    </>
  );
}
