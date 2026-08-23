"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { URGENCIAS } from "@yasta/shared";
import { useAccion } from "@/components/acciones";
import { soles } from "@/lib/formato";
import { crearSolicitud } from "./actions";

export type Rubro = {
  id: string;
  name: string;
  description: string | null;
  price_range_min: number | null;
  price_range_max: number | null;
};

/** Emoji por rubro; si aparece uno nuevo cae en la llave por defecto. */
const ICONOS: Record<string, string> = {
  Electricista: "⚡",
  Gasfitero: "🚰",
  "Técnico en refrigeración": "❄️",
  "Técnico en lavadoras": "🌀",
  Cerrajero: "🔑",
  Pintor: "🎨",
  Carpintero: "🪚",
  Albañil: "🧱",
  "Técnico en cómputo": "💻",
  "Técnico en redes": "📶",
  Gasista: "🔥",
  Vidriero: "🪟",
  Jardinero: "🌿",
  Fumigador: "🐜",
  "Servicio de limpieza": "🧼",
  "Mudanzas y fletes": "🚚",
};

const PASOS = ["Rubro", "Problema", "Ubicación"] as const;

export function FormularioSolicitud({ rubros }: { rubros: Rubro[] }) {
  const router = useRouter();
  const { correr, enCurso } = useAccion();

  const [paso, setPaso] = useState(0);
  const [tradeId, setTradeId] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [urgencia, setUrgencia] = useState<string>("normal");
  const [direccion, setDireccion] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [ubicando, setUbicando] = useState(false);
  const [errorGps, setErrorGps] = useState("");

  const rubroElegido = useMemo(() => rubros.find((r) => r.id === tradeId), [rubros, tradeId]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return rubros;
    return rubros.filter(
      (r) => r.name.toLowerCase().includes(q) || (r.description ?? "").toLowerCase().includes(q)
    );
  }, [rubros, busqueda]);

  const puedeAvanzar =
    (paso === 0 && Boolean(tradeId)) ||
    (paso === 1 && descripcion.trim().length >= 10) ||
    (paso === 2 && Boolean(coords) && direccion.trim().length >= 5);

  const ubicarme = () => {
    setErrorGps("");
    if (!navigator.geolocation) {
      setErrorGps("Tu navegador no permite compartir la ubicación. Escribe la dirección exacta.");
      return;
    }
    setUbicando(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setUbicando(false);
      },
      () => {
        setErrorGps("No pudimos leer tu ubicación. Activa el GPS y vuelve a intentarlo.");
        setUbicando(false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  };

  const enviar = async () => {
    if (!coords) return;
    const salioBien = await correr(async () => {
      const resultado = await crearSolicitud({
        tradeId,
        descripcion: descripcion.trim(),
        direccion: direccion.trim(),
        urgencia,
        lat: coords.lat,
        lng: coords.lng,
      });
      if (resultado.ok) router.push(`/solicitudes/${resultado.datos}`);
      return resultado;
    });
    return salioBien;
  };

  return (
    <div className="pila-lg">
      {/* Progreso del asistente */}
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

      {/* Paso 1 — rubro */}
      {paso === 0 ? (
        <div className="pila anim-entrada">
          <h2 style={{ fontSize: "1.35rem" }}>¿Qué necesitas resolver?</h2>

          <input
            type="search"
            className="entrada"
            placeholder="Busca: fuga, cortocircuito, pintura…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar rubro"
          />

          <div className="opciones opciones-auto" role="radiogroup" aria-label="Rubro del servicio">
            {filtrados.map((rubro) => (
              <label key={rubro.id} className="opcion">
                <input
                  type="radio"
                  name="rubro"
                  value={rubro.id}
                  checked={tradeId === rubro.id}
                  onChange={() => setTradeId(rubro.id)}
                />
                <span className="opcion-cuerpo">
                  <span className="opcion-icono" aria-hidden="true">{ICONOS[rubro.name] ?? "🔧"}</span>
                  <span className="opcion-titulo">{rubro.name}</span>
                  {rubro.price_range_min ? (
                    <span className="opcion-desc">
                      desde {soles(rubro.price_range_min)}
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>

          {filtrados.length === 0 ? (
            <p className="texto-sm texto-mudo centrado">
              No encontramos ese rubro. Prueba con otra palabra.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Paso 2 — descripción y urgencia */}
      {paso === 1 ? (
        <div className="pila anim-entrada">
          <h2 style={{ fontSize: "1.35rem" }}>Cuéntanos qué pasa</h2>

          <div className="campo">
            <label className="etiqueta" htmlFor="descripcion">
              Descripción del problema
            </label>
            <textarea
              id="descripcion"
              className="area"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value.slice(0, 600))}
              placeholder="Ej: Hay una fuga bajo el lavadero de la cocina, gotea desde ayer y ya mojó el mueble."
              aria-describedby="ayuda-descripcion"
            />
            <span id="ayuda-descripcion" className="pista">
              {descripcion.trim().length < 10
                ? "Mínimo 10 caracteres. Mientras más detalles, mejor será el presupuesto."
                : `${descripcion.length}/600 caracteres`}
            </span>
          </div>

          <div className="campo">
            <span className="etiqueta">¿Para cuándo lo necesitas?</span>
            <div className="opciones opciones-auto" role="radiogroup" aria-label="Urgencia">
              {URGENCIAS.map((u) => (
                <label key={u.valor} className="opcion">
                  <input
                    type="radio"
                    name="urgencia"
                    value={u.valor}
                    checked={urgencia === u.valor}
                    onChange={() => setUrgencia(u.valor)}
                  />
                  <span className="opcion-cuerpo">
                    <span className="opcion-icono" aria-hidden="true">{u.icono}</span>
                    <span className="opcion-titulo">{u.etiqueta}</span>
                    <span className="opcion-desc">{u.detalle}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* Paso 3 — ubicación */}
      {paso === 2 ? (
        <div className="pila anim-entrada">
          <h2 style={{ fontSize: "1.35rem" }}>¿Dónde vamos?</h2>

          <div className="campo">
            <span className="etiqueta">📍 Tu ubicación</span>
            {coords ? (
              <div className="aviso aviso-exito">
                <span aria-hidden="true">✅</span>
                <span>
                  Ubicación capturada. Buscaremos técnicos alrededor de este punto.
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={ubicarme}
                className="btn btn-secondary btn-bloque"
                data-cargando={ubicando ? "true" : undefined}
                disabled={ubicando}
              >
                📡 Usar mi ubicación actual
              </button>
            )}
            {errorGps ? <span className="error-campo">{errorGps}</span> : null}
          </div>

          <div className="campo">
            <label className="etiqueta" htmlFor="direccion">
              🏠 Dirección y referencia
            </label>
            <input
              id="direccion"
              className="entrada"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value.slice(0, 160))}
              placeholder="Calle Los Cedros 245, frente a la farmacia"
              autoComplete="street-address"
            />
            <span className="pista">
              El técnico la verá solo cuando acepte tu solicitud.
            </span>
          </div>

          {/* Resumen antes de enviar */}
          <div className="tarjeta" style={{ background: "var(--color-surface-sunken)" }}>
            <p className="texto-xs texto-mudo texto-fuerte">RESUMEN</p>
            <div className="fila-entre mt-sm texto-sm">
              <span className="texto-sec">Servicio</span>
              <span className="texto-fuerte">{rubroElegido?.name}</span>
            </div>
            {rubroElegido?.price_range_min && rubroElegido?.price_range_max ? (
              <div className="fila-entre mt-sm texto-sm">
                <span className="texto-sec">Rango referencial</span>
                <span className="texto-fuerte">
                  {soles(rubroElegido.price_range_min)} – {soles(rubroElegido.price_range_max)}
                </span>
              </div>
            ) : null}
            <p className="texto-xs texto-mudo mt-sm">
              El precio final lo propone el técnico al aceptar. No pagas nada hasta ese momento.
            </p>
          </div>
        </div>
      ) : null}

      {/* Controles */}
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
            🚀 Buscar técnico ahora
          </button>
        )}
      </div>
    </div>
  );
}
