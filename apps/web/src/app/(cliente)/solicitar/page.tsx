import { obtenerSesion } from "@/lib/auth";

export const metadata = { title: "Solicitar un servicio | Yasta" };

export default async function SolicitarPage() {
  const sesion = await obtenerSesion();

  return (
    <main className="container" style={{ paddingTop: "calc(var(--header-height) + 2rem)" }}>
      <h1>Solicitar un servicio</h1>
      <p style={{ color: "var(--color-text-secondary)", marginTop: "1rem" }}>
        Hola {sesion?.fullName}. Describe tu problema y te conectaremos con el técnico ideal.
      </p>
      <p style={{ color: "var(--color-text-muted)", marginTop: "2rem" }}>
        El formulario de solicitud llega en la Fase 1.3.
      </p>
    </main>
  );
}
