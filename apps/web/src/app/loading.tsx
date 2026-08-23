/** Esqueleto genérico mientras el servidor arma la pantalla. */
export default function Cargando() {
  return (
    <div className="pantalla" aria-busy="true" aria-label="Cargando">
      <div className="esqueleto esqueleto-titulo" />
      <div className="esqueleto esqueleto-linea" style={{ width: "80%" }} />
      <div className="pila mt-lg">
        <div className="esqueleto esqueleto-tarjeta" />
        <div className="esqueleto esqueleto-tarjeta" />
      </div>
    </div>
  );
}
