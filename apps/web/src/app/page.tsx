import Link from "next/link";
import { obtenerSesion, RUTA_POR_ROL } from "@/lib/auth";
import { MarcaYasta } from "@/components/marca-yasta";
import { BotonTema } from "@/components/tema";
import estilos from "./page.module.css";

export const metadata = {
  title: "Yasta | Técnicos a domicilio en Piura",
  description:
    "Se malogró algo en casa y necesitas un técnico de verdad. Verificamos su DNI, el precio se cierra antes de empezar y tu pago queda guardado hasta que confirmes.",
};

/** Lo que le vendemos al cliente: confianza, precio y respaldo. En ese orden. */
const PARA_CLIENTE = [
  {
    clave: "Verificado",
    titulo: "No entra cualquiera a tu casa",
    texto:
      "Revisamos el DNI de cada técnico a mano antes de dejarlo trabajar. Y ves su calificación real, puesta solo por gente que le pagó.",
  },
  {
    clave: "Precio cerrado",
    titulo: "Sabes cuánto antes de empezar",
    texto:
      "El técnico lee tu problema y te pone el monto. Lo aceptas o no. Nada de «esto salió más caro» a mitad del trabajo.",
  },
  {
    clave: "Pago protegido",
    titulo: "Tu plata no se mueve hasta que digas",
    texto:
      "Guardamos el pago y se lo entregamos al técnico solo cuando confirmas que quedó bien. Si no llega, te lo devolvemos.",
  },
];

/** Lo que le vendemos al técnico: trabajo, control y cobro seguro. */
const PARA_TECNICO = [
  {
    clave: "Tu zona",
    titulo: "El trabajo te llega al teléfono",
    texto:
      "Solo solicitudes de tus oficios y del radio que tú marcaste. Deja de repartir volantes y de esperar que suene.",
  },
  {
    clave: "Tú cotizas",
    titulo: "El precio lo pones tú",
    texto:
      "Lees el problema, pones tu monto y recién ahí aceptas. Sin subastas, sin regateo, sin bajar tarifas para ganar el trabajo.",
  },
  {
    clave: "Cobro seguro",
    titulo: "Sales con el pago ya hecho",
    texto:
      "El cliente paga antes de que salgas de tu casa. Te liquidamos por Yape cada lunes, con la referencia de la operación.",
  },
];

export default async function Home() {
  const sesion = await obtenerSesion();

  return (
    <div className={estilos.pagina}>
      {/* ==================================================================
          Promesa. Un solo golpe, a página completa.
         ================================================================== */}
      <section className={estilos.promesa}>
        <header className={estilos.cabecera}>
          <div className={`container ${estilos.cabeceraInterior}`}>
            <Link href="/" className={estilos.marcaPortada} aria-label="Yasta, inicio">
              <MarcaYasta tamano={28} />
            </Link>

            <div className={estilos.cabeceraAcciones}>
              <BotonTema />
              {sesion ? (
                <Link href={RUTA_POR_ROL[sesion.role]} className={estilos.entrar}>
                  Ir a mi panel
                </Link>
              ) : (
                <Link href="/auth/login" className={estilos.entrar}>
                  Entrar
                </Link>
              )}
            </div>
          </div>
        </header>

        <div className="container">
          <div className={estilos.promesaInterior}>
            <h1 className={estilos.titular}>
              Se malogró.
              <br />
              <span className={estilos.sello}>Yasta</span>
            </h1>

            <p className={estilos.bajada}>
              Técnicos verificados de tu distrito, en Piura. Precio cerrado antes de
              empezar y tu pago guardado hasta que confirmes.
            </p>

            {/* Las dos puertas: cada una pintada del color de su apartado. */}
            <div className={estilos.puertas}>
              <Link href="#clientes" className={`${estilos.puerta} ${estilos.puertaCliente}`}>
                <span className={estilos.puertaClave}>Necesito ayuda</span>
                <span className={estilos.puertaTitulo}>Busco un técnico →</span>
                <span className={estilos.puertaPie}>
                  Electricista, gasfitero, pintor y 13 oficios más.
                </span>
              </Link>

              <Link href="#tecnicos" className={`${estilos.puerta} ${estilos.puertaTecnico}`}>
                <span className={estilos.puertaClave}>Tengo el oficio</span>
                <span className={estilos.puertaTitulo}>Soy técnico →</span>
                <span className={estilos.puertaPie}>
                  Recibe trabajos de tu zona y cobra seguro.
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main id="contenido">
        {/* ==================================================================
            Apartado 1 — CLIENTE. Papel.
           ================================================================== */}
        <section className={`${estilos.apartado} ${estilos.apartadoCliente}`} id="clientes">
          <div className="container">
            <p className={estilos.rotulo}>Para clientes</p>
            <h2 className={estilos.titulo}>Un técnico de verdad, hoy.</h2>
            <p className={estilos.entradilla}>
              Describes qué se malogró, compartes tu ubicación y listo. Avisamos a los
              técnicos verificados que están cerca; el primero que acepta te pone precio.
            </p>

            <div className={estilos.argumentos}>
              {PARA_CLIENTE.map((punto) => (
                <article key={punto.clave} className={estilos.argumento}>
                  <p className={estilos.argumentoClave}>{punto.clave}</p>
                  <h3 className={estilos.argumentoTitulo}>{punto.titulo}</h3>
                  <p className={estilos.argumentoTexto}>{punto.texto}</p>
                </article>
              ))}
            </div>

            <div className={estilos.remate}>
              <Link href="/auth/registro" className={estilos.boton}>
                Pedir un técnico
              </Link>
              <span className={estilos.remateNota}>
                Gratis · Toma menos de un minuto
              </span>
            </div>
          </div>
        </section>

        {/* ==================================================================
            Apartado 2 — TÉCNICO. Tinta.
           ================================================================== */}
        <section className={`${estilos.apartado} ${estilos.apartadoTecnico}`} id="tecnicos">
          <div className="container">
            <div className={estilos.tecnicoRejilla}>
              <div>
                <p className={estilos.rotulo}>Para técnicos</p>
                <h2 className={estilos.titulo}>Deja de buscar clientes.</h2>
                <p className={estilos.entradilla}>
                  Te registras, verificamos tu DNI y empiezas a recibir solicitudes de tu
                  zona. Sin mensualidad y sin pagar por «contactos» que nunca contestan.
                </p>

                <div className={estilos.argumentos}>
                  {PARA_TECNICO.map((punto) => (
                    <article key={punto.clave} className={estilos.argumento}>
                      <p className={estilos.argumentoClave}>{punto.clave}</p>
                      <h3 className={estilos.argumentoTitulo}>{punto.titulo}</h3>
                      <p className={estilos.argumentoTexto}>{punto.texto}</p>
                    </article>
                  ))}
                </div>

                <div className={estilos.remate}>
                  <Link href="/auth/registro?role=technician" className={estilos.boton}>
                    Quiero recibir trabajos
                  </Link>
                  <span className={estilos.remateNota}>
                    15 % de comisión · Sin mensualidad
                  </span>
                </div>
              </div>

              {/* Lo que le aparece al técnico cuando entra una solicitud. */}
              <div>
                <div className={estilos.muestra} aria-hidden="true">
                  <div className={estilos.muestraCabecera}>
                    <span className={estilos.muestraRubro}>Gasfitero</span>
                    <span className={estilos.muestraUrgencia}>Urgente</span>
                  </div>

                  <p className={estilos.muestraTexto}>
                    «La tubería del lavadero gotea y ya se hinchó el mueble.»
                  </p>

                  <div className={estilos.muestraDato}>
                    <span>Responde en</span>
                    <span>3:42</span>
                  </div>
                  <div className={estilos.muestraBarra}>
                    <span className={estilos.muestraBarraRelleno} />
                  </div>

                  <div className={estilos.muestraDato}>
                    <span>Recibes</span>
                    <span className={estilos.muestraMonto}>S/ 102.00</span>
                  </div>
                </div>

                <p className={estilos.muestraPie}>Así se ve en tu teléfono</p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================================================================
            Cierre
           ================================================================== */}
        <section className={estilos.cierre}>
          <div className="container">
            <MarcaYasta tamano={44} conTexto={false} className={estilos.marcaPortada} />

            <h2 className={estilos.cierreTitulo}>¿Empezamos?</h2>

            <div className={estilos.cierreAcciones}>
              <Link href="/auth/registro" className={estilos.botonSolido}>
                Pedir un técnico
              </Link>
              <Link href="/auth/registro?role=technician" className={estilos.botonContorno}>
                Soy técnico
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={estilos.pie}>
        <div className={`container ${estilos.pieInterior}`}>
          <Link href="/" className={estilos.marcaPie} aria-label="Yasta, inicio">
            <MarcaYasta tamano={24} />
          </Link>

          <nav className={estilos.pieEnlaces} aria-label="Enlaces del pie">
            <a href="#clientes">Clientes</a>
            <a href="#tecnicos">Técnicos</a>
            <Link href="/auth/login">Entrar</Link>
          </nav>

          <p className={estilos.pieFolio}>
            Yasta · Técnicos a domicilio · Piura, Perú · 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
