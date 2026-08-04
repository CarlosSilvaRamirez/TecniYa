export const metadata = { title: "Mis servicios | Yasta" };

export default function MisServiciosPage() {
  return (
    <main className="container" style={{ paddingTop: "calc(var(--header-height) + 2rem)" }}>
      <h1>Mis servicios</h1>
      <p style={{ color: "var(--color-text-secondary)", marginTop: "1rem" }}>
        Aquí verás el historial y estado de tus solicitudes.
      </p>
    </main>
  );
}
