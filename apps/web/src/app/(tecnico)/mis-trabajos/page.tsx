export const metadata = { title: "Mis trabajos | Yasta" };

export default function MisTrabajosPage() {
  return (
    <main className="container" style={{ paddingTop: "calc(var(--header-height) + 2rem)" }}>
      <h1>Mis trabajos</h1>
      <p style={{ color: "var(--color-text-secondary)", marginTop: "1rem" }}>
        Aquí verás tus trabajos en progreso y completados.
      </p>
    </main>
  );
}
