"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAccion } from "@/components/acciones";
import { distancia } from "@/lib/formato";
import { guardarPerfil } from "./actions";

type Rubro = { id: string; name: string };

const PASOS = ["Rubros", "Zona", "Identidad"] as const;
const MAX_RUBROS = 5;

export function FormularioOnboarding({
  rubros,
  inicial,
}: {
  rubros: Rubro[];
  inicial: {
    bio: string;
    experiencia: number;
    dni: string;
    telefonoPago: string;
    radio: number;
    rubros: string[];
  };
}) {
  const router = useRouter();
  const { correr, enCurso } = useAccion();

  const [paso, setPaso] = useState(0);
  const [seleccion, setSeleccion] = useState<string[]>(inicial.rubros);
  const [bio, setBio] = useState(inicial.bio);
  const [experiencia, setExperiencia] = useState(inicial.experiencia);
  const [dni, setDni] = useState(inicial.dni);
  const [telefonoPago, setTelefonoPago] = useState(inicial.telefonoPago);
  const [radio, setRadio] = useState(inicial.radio);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [ubicando, setUbicando] = useState(false);
  const [errorGps, setErrorGps] = useState("");

  const alternarRubro = (id: string) => {
    setSeleccion((previos) =>
      previos.includes(id)
        ? previos.filter((r) => r !== id)
        : previos.length >= MAX_RUBROS
          ? previos
          : [...previos, id]
    );
  };

  const ubicarme = () => {
    setErrorGps("");
    if (!navigator.geolocation) {
      setErrorGps("Tu navegador no permite compartir la ubicación.");
      return;
    }
    setUbicando(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setUbicando(false);
      },
      () => {
        setErrorGps("No pudimos leer tu ubicación. Activa el GPS e inténtalo otra vez.");
        setUbicando(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const puedeAvanzar =
    (paso === 0 && seleccion.length > 0) ||
    (paso === 1 && Boolean(coords)) ||
    (paso === 2 && /^\d{8}$/.test(dni) && /^9\d{8}$/.test(telefonoPago));

  const enviar = () =>
    correr(
      async () => {
        if (!coords) return { ok: false as const, error: "Falta tu zona base." };
        const resultado = await guardarPerfil({
          bio: bio.trim(),
          experiencia,
          dni,
          telefonoPago,
          lat: coords.lat,
          lng: coords.lng,
          radio,
          rubros: seleccion,
        });
        if (resultado.ok) router.push("/ofertas");
        return resultado;
      },
      { exito: "Perfil enviado. Te avisaremos cuando esté verificado." }
    );

  return (
    <div className="pila-lg">
      <div>
        <div className="fila-entre texto-xs texto-mudo texto-fuerte">
          <span>PASO {paso + 1} DE {PASOS.length}</span>
          <span>{PASOS[paso]}</span>
        </div>
        <div className="contador-barra mt-sm">
          <div
            className="contador-relleno"
            style={{
              width: `${((paso + 1) / PASOS.length) * 100}%`,
              background: "linear-gradient(90deg, var(--color-primary-light), var(--color-primary-dark))",
            }}
          />
        </div>
      </div>

      {/* Paso 1 — rubros */}
      {paso === 0 ? (
        <div className="pila anim-entrada">
          <div>
            <h2 style={{ fontSize: "1.25rem" }}>¿En qué trabajas?</h2>
            <p className="texto-sm texto-sec">
              Elige hasta {MAX_RUBROS} rubros. Solo recibirás solicitudes de estos.
            </p>
          </div>

          <div className="opciones opciones-auto">
            {rubros.map((rubro) => {
              const activo = seleccion.includes(rubro.id);
              return (
                <label key={rubro.id} className="opcion">
                  <input
                    type="checkbox"
                    checked={activo}
                    onChange={() => alternarRubro(rubro.id)}
                    disabled={!activo && seleccion.length >= MAX_RUBROS}
                  />
                  <span className="opcion-cuerpo">
                    <span className="opcion-titulo">{rubro.name}</span>
                    <span className="opcion-desc">{activo ? "Seleccionado" : "Tocar para elegir"}</span>
                  </span>
                </label>
              );
            })}
          </div>

          <p className="texto-xs texto-mudo">{seleccion.length} de {MAX_RUBROS} seleccionados</p>

          <div className="campo">
            <label className="etiqueta" htmlFor="experiencia">Años de experiencia</label>
            <input
              id="experiencia"
              type="number"
              className="entrada"
              min={0}
              max={60}
              value={experiencia}
              onChange={(e) => setExperiencia(Number(e.target.value))}
            />
          </div>

          <div className="campo">
            <label className="etiqueta" htmlFor="bio">Preséntate (opcional)</label>
            <textarea
              id="bio"
              className="area"
              style={{ minHeight: 90 }}
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 300))}
              placeholder="Técnico electricista con taller propio en Castilla. Trabajo con garantía de 3 meses."
            />
          </div>
        </div>
      ) : null}

      {/* Paso 2 — zona base */}
      {paso === 1 ? (
        <div className="pila anim-entrada">
          <div>
            <h2 style={{ fontSize: "1.25rem" }}>¿Desde dónde sales?</h2>
            <p className="texto-sm texto-sec">
              Usamos este punto para ofrecerte los trabajos más cercanos. No se muestra a los clientes.
            </p>
          </div>

          {coords ? (
            <div className="aviso aviso-exito">
              <span aria-hidden="true">✅</span>
              <span>Zona base registrada.</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={ubicarme}
              className="btn btn-secondary btn-bloque"
              data-cargando={ubicando ? "true" : undefined}
              disabled={ubicando}
            >
              📍 Usar mi ubicación actual
            </button>
          )}
          {errorGps ? <span className="error-campo">{errorGps}</span> : null}

          <div className="campo">
            <label className="etiqueta" htmlFor="radio">
              Radio de cobertura: <strong>{distancia(radio)}</strong>
            </label>
            <input
              id="radio"
              type="range"
              className="rango"
              min={1000}
              max={30000}
              step={1000}
              value={radio}
              onChange={(e) => setRadio(Number(e.target.value))}
            />
            <span className="pista">
              Mientras más amplio, más trabajos recibes — pero también más viajes largos.
            </span>
          </div>
        </div>
      ) : null}

      {/* Paso 3 — identidad y cobro */}
      {paso === 2 ? (
        <div className="pila anim-entrada">
          <div>
            <h2 style={{ fontSize: "1.25rem" }}>Verificación y cobros</h2>
            <p className="texto-sm texto-sec">
              Revisamos tu identidad a mano antes de activarte. Es lo que hace que los clientes confíen.
            </p>
          </div>

          <div className="campo">
            <label className="etiqueta" htmlFor="dni">DNI</label>
            <input
              id="dni"
              className="entrada"
              inputMode="numeric"
              maxLength={8}
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
              placeholder="45678901"
              aria-invalid={dni.length > 0 && !/^\d{8}$/.test(dni)}
            />
            <span className="pista">8 dígitos. Solo lo ven los administradores de Yasta.</span>
          </div>

          <div className="campo">
            <label className="etiqueta" htmlFor="telefono-pago">Número de Yape o Plin</label>
            <input
              id="telefono-pago"
              className="entrada"
              inputMode="numeric"
              maxLength={9}
              value={telefonoPago}
              onChange={(e) => setTelefonoPago(e.target.value.replace(/\D/g, "").slice(0, 9))}
              placeholder="987654321"
              aria-invalid={telefonoPago.length > 0 && !/^9\d{8}$/.test(telefonoPago)}
            />
            <span className="pista">Aquí te transferimos tus liquidaciones semanales.</span>
          </div>

          <div className="aviso aviso-info">
            <span aria-hidden="true">ℹ️</span>
            <span>
              Yasta cobra <strong>15 %</strong> de comisión sobre el precio que tú propongas. El resto
              es tuyo y se te liquida cada semana.
            </span>
          </div>
        </div>
      ) : null}

      <div className="fila" style={{ gap: "0.5rem" }}>
        {paso > 0 ? (
          <button type="button" className="btn btn-secondary" onClick={() => setPaso((p) => p - 1)}>
            Atrás
          </button>
        ) : null}

        {paso < PASOS.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary crecer"
            disabled={!puedeAvanzar}
            onClick={() => setPaso((p) => p + 1)}
          >
            Continuar
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-lg crecer"
            disabled={!puedeAvanzar || enCurso}
            data-cargando={enCurso ? "true" : undefined}
            onClick={() => void enviar()}
          >
            Enviar para verificación
          </button>
        )}
      </div>
    </div>
  );
}
