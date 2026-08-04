import { obtenerSesion } from "@/lib/auth";

export const metadata = { title: "Verificar técnicos | Yasta" };

export default async function VerificarPage() {
  const sesion = await obtenerSesion();

  return (
    <main className="container" style={{ paddingTop: "calc(var(--header-height) + 2rem)" }}>
      <h1>Verificar técnicos</h1>
      <p style={{ color: "var(--color-text-secondary)", marginTop: "1rem" }}>
        Hola {sesion?.fullName}. Panel para aprobar o rechazar solicitudes de técnicos pendientes.
      </p>
      <p style={{ color: "var(--color-text-muted)", marginTop: "2rem" }}>
        La cola de verificación llega en la Fase 1.2.
      </p>
    </main>
  );
}
