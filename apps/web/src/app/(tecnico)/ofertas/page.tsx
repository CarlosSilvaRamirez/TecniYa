import { obtenerSesion } from "@/lib/auth";

export const metadata = { title: "Ofertas entrantes | Yasta" };

export default async function OfertasPage() {
  const sesion = await obtenerSesion();

  return (
    <main className="container" style={{ paddingTop: "calc(var(--header-height) + 2rem)" }}>
      <h1>Ofertas entrantes</h1>
      <p style={{ color: "var(--color-text-secondary)", marginTop: "1rem" }}>
        Hola {sesion?.fullName}. Aquí recibirás solicitudes de servicio en tu zona.
      </p>
      <p style={{ color: "var(--color-text-muted)", marginTop: "2rem" }}>
        El matching en tiempo real llega en la Fase 1.3.
      </p>
    </main>
  );
}
