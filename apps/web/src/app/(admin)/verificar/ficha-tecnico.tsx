"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { distancia, fechaCorta, iniciales } from "@/lib/formato";
import { revisarTecnico } from "../actions";

export type TecnicoEnRevision = {
  id: string;
  nombre: string;
  telefono: string | null;
  dni: string | null;
  bio: string | null;
  experiencia: number;
  radio: number;
  telefonoPago: string | null;
  rubros: string[];
  desde: string;
  tieneZona: boolean;
};

export function FichaTecnico({ tecnico }: { tecnico: TecnicoEnRevision }) {
  const { correr, enCurso } = useAccion();
  const router = useRouter();
  const [rechazando, setRechazando] = useState(false);
  const [motivo, setMotivo] = useState("");

  const decidir = (aprobar: boolean) =>
    correr(
      async () => {
        const resultado = await revisarTecnico(tecnico.id, aprobar, motivo.trim() || undefined);
        if (resultado.ok) {
          setRechazando(false);
          router.refresh();
        }
        return resultado;
      },
      { exito: aprobar ? "Técnico aprobado." : "Técnico rechazado." }
    );

  return (
    <article className="tarjeta anim-entrada">
      <div className="fila">
        <span className="avatar avatar-lg" aria-hidden="true">{iniciales(tecnico.nombre)}</span>
        <div className="crecer">
          <p className="texto-fuerte" style={{ fontSize: "1.05rem" }}>{tecnico.nombre}</p>
          <p className="texto-xs texto-mudo">Solicitó el {fechaCorta(tecnico.desde)}</p>
        </div>
      </div>

      <dl
        className="mt-md texto-sm pila-sm"
        style={{
          padding: "0.75rem 1rem",
          background: "var(--color-surface-sunken)",
          borderRadius: "var(--radius-md)",
        }}
      >
        <div className="fila-entre">
          <dt className="texto-mudo">DNI</dt>
          <dd className="texto-fuerte">{tecnico.dni ?? "—"}</dd>
        </div>
        <div className="fila-entre">
          <dt className="texto-mudo">Celular</dt>
          <dd>{tecnico.telefono ?? "—"}</dd>
        </div>
        <div className="fila-entre">
          <dt className="texto-mudo">Yape / Plin</dt>
          <dd>{tecnico.telefonoPago ?? "—"}</dd>
        </div>
        <div className="fila-entre">
          <dt className="texto-mudo">Experiencia</dt>
          <dd>{tecnico.experiencia} años</dd>
        </div>
        <div className="fila-entre">
          <dt className="texto-mudo">Cobertura</dt>
          <dd>{tecnico.tieneZona ? distancia(tecnico.radio) : "⚠️ sin zona base"}</dd>
        </div>
      </dl>

      <div className="fila mt-md" style={{ flexWrap: "wrap", gap: "0.35rem" }}>
        {tecnico.rubros.map((r) => (
          <span key={r} className="pildora pildora-neutra">{r}</span>
        ))}
      </div>

      {tecnico.bio ? (
        <p className="texto-sm texto-sec mt-md" style={{ fontStyle: "italic" }}>«{tecnico.bio}»</p>
      ) : null}

      {rechazando ? (
        <div className="pila mt-md">
          <div className="campo">
            <label className="etiqueta" htmlFor={`motivo-${tecnico.id}`}>
              Motivo del rechazo (lo verá el técnico)
            </label>
            <input
              id={`motivo-${tecnico.id}`}
              className="entrada"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value.slice(0, 200))}
              placeholder="El DNI no coincide con el nombre registrado."
              autoFocus
            />
          </div>
          <div className="fila" style={{ gap: "0.5rem" }}>
            <button type="button" className="btn btn-secondary crecer" onClick={() => setRechazando(false)}>
              Volver
            </button>
            <button
              type="button"
              className="btn btn-peligro crecer"
              onClick={() => void decidir(false)}
              data-cargando={enCurso ? "true" : undefined}
              disabled={enCurso || motivo.trim().length < 5}
            >
              Confirmar rechazo
            </button>
          </div>
        </div>
      ) : (
        <div className="fila mt-md" style={{ gap: "0.5rem" }}>
          <button type="button" className="btn btn-peligro" onClick={() => setRechazando(true)}>
            Rechazar
          </button>
          <button
            type="button"
            className="btn btn-primary crecer"
            onClick={() => void decidir(true)}
            data-cargando={enCurso ? "true" : undefined}
            disabled={enCurso || !tecnico.tieneZona}
          >
            ✅ Aprobar técnico
          </button>
        </div>
      )}
    </article>
  );
}
