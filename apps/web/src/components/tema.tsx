"use client";

import { useSyncExternalStore } from "react";

const CLAVE = "yasta-tema";

/**
 * Script que corre antes de pintar para evitar el parpadeo blanco al cargar
 * en modo oscuro. Va inline en el <head>, así que no puede depender de React.
 */
export const SCRIPT_TEMA = `
(function(){try{
  var t = localStorage.getItem('${CLAVE}');
  if(!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
}catch(e){}})();
`;

/**
 * El tema vive en el atributo `data-theme` del <html>, no en el estado de React:
 * lo escribe el script de arranque antes de que exista el árbol. Lo leemos con
 * `useSyncExternalStore` para que la hidratación no choque.
 */
function suscribir(alCambiar: () => void) {
  const observador = new MutationObserver(alCambiar);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observador.disconnect();
}

const leerCliente = () => document.documentElement.dataset.theme ?? "light";
const leerServidor = () => "light";

export function BotonTema() {
  const tema = useSyncExternalStore(suscribir, leerCliente, leerServidor);
  const oscuro = tema === "dark";

  const alternar = () => {
    const nuevo = oscuro ? "light" : "dark";
    document.documentElement.dataset.theme = nuevo;
    try {
      localStorage.setItem(CLAVE, nuevo);
    } catch {
      // Modo incógnito con almacenamiento bloqueado: el tema dura la sesión.
    }
  };

  return (
    <button
      type="button"
      onClick={alternar}
      className="btn btn-ghost btn-sm"
      style={{ padding: "0.4rem", minHeight: 38, width: 38, borderRadius: "50%" }}
      aria-label={oscuro ? "Cambiar a tema claro" : "Cambiar a tema oscuro"}
      title={oscuro ? "Tema claro" : "Tema oscuro"}
    >
      <span aria-hidden="true">{oscuro ? "☀️" : "🌙"}</span>
    </button>
  );
}
