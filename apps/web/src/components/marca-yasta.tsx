import estilos from "./marca-yasta.module.css";

/**
 * Marca de Yasta.
 *
 * El símbolo es un rayo cuya cola se convierte en el brazo largo de un visto:
 * el oficio entra por arriba y sale resuelto. Es la misma idea que el nombre
 * — «ya está» —, dicha en un solo trazo.
 *
 * Va como SVG en línea: escala sin perder filo, hereda el color del contexto
 * y no cuesta una petición extra.
 */
export function MarcaYasta({
  tamano = 26,
  conTexto = true,
  className = "",
}: {
  tamano?: number;
  conTexto?: boolean;
  className?: string;
}) {
  return (
    <span className={`${estilos.marca} ${className}`}>
      <svg
        className={estilos.simbolo}
        width={tamano}
        height={tamano}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path
          d="M9.5 2.5 L4 12 H9 L6.5 18.5 L21.5 4.5"
          stroke="currentColor"
          strokeWidth="2.7"
          strokeLinecap="square"
          strokeLinejoin="round"
        />
      </svg>

      {conTexto ? (
        <span className={estilos.palabra} style={{ fontSize: tamano * 0.82 }}>
          Yasta
        </span>
      ) : (
        <span className="solo-lectores">Yasta</span>
      )}
    </span>
  );
}
