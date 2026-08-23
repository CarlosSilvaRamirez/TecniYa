import Link from "next/link";

export const metadata = { title: "Página no encontrada" };

export default function NoEncontrado() {
  return (
    <main className="pantalla centrado" id="contenido">
      <div className="vacio anim-escalar">
        <div className="vacio-icono" aria-hidden="true">🧭</div>
        <h1 style={{ fontSize: "1.5rem" }}>No encontramos esta página</h1>
        <p>Puede que el enlace haya cambiado o que el servicio ya no exista.</p>
        <Link href="/" className="btn btn-primary mt-md">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
