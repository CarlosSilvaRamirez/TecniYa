"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { cambiarDisponibilidad } from "../onboarding/actions";

/** Un técnico ocupado se saca a sí mismo del matching sin perder la cuenta. */
export function InterruptorDisponibilidad({ inicial }: { inicial: boolean }) {
  const [disponible, setDisponible] = useState(inicial);
  const { correr, enCurso } = useAccion();
  const router = useRouter();

  const alternar = async () => {
    const siguiente = !disponible;
    setDisponible(siguiente); // Optimista: el interruptor responde al instante.
    const salioBien = await correr(async () => cambiarDisponibilidad(siguiente));
    if (!salioBien) setDisponible(!siguiente);
    else router.refresh();
  };

  return (
    <div className="tarjeta fila-entre anim-entrada d-1">
      <div>
        <p className="texto-fuerte">{disponible ? "Recibiendo trabajos" : "No disponible"}</p>
        <p className="texto-xs texto-mudo">
          {disponible
            ? "Apágalo si estás ocupado o fuera de tu zona."
            : "No te llegarán nuevas ofertas hasta que lo actives."}
        </p>
      </div>

      <label className="switch">
        <input
          type="checkbox"
          checked={disponible}
          onChange={() => void alternar()}
          disabled={enCurso}
        />
        <span className="switch-pista" />
        <span className="solo-lectores">Disponibilidad para recibir trabajos</span>
      </label>
    </div>
  );
}
