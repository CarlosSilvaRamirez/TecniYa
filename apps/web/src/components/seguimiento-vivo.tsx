"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Refresca el Server Component cuando cambia una fila que le importa.
 * Es lo que hace que el cliente vea "técnico en camino" sin recargar.
 *
 * No trae datos: solo dispara `router.refresh()`, y el servidor vuelve a
 * renderizar con las políticas RLS aplicadas. Nada de lógica duplicada.
 */
export function SeguimientoVivo({
  tabla,
  filtro,
  canal,
}: {
  tabla: "service_requests" | "request_offers" | "jobs";
  /** Filtro de Realtime, p. ej. `id=eq.<uuid>`. */
  filtro: string;
  canal: string;
}) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();

    const suscripcion = supabase
      .channel(canal)
      .on("postgres_changes", { event: "*", schema: "public", table: tabla, filter: filtro }, () => {
        router.refresh();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(suscripcion);
    };
  }, [tabla, filtro, canal, router]);

  return null;
}
