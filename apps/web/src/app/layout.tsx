import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, Inter } from "next/font/google";
import { ProveedorTostadas } from "@/components/tostadas";
import { SCRIPT_TEMA } from "@/components/tema";
import "./globals.css";

/**
 * Tres voces tipográficas, cada una con un trabajo:
 *  - Archivo: rótulo. Pesada y ancha, como la pintura de un letrero de taller.
 *  - Inter: lectura. Neutra a propósito, no compite con el rótulo.
 *  - IBM Plex Mono: datos. Etiquetas de campo, montos y folios — la voz del formulario.
 * Se autoalojan con next/font, así que no hay petición a Google al cargar.
 */
const archivo = Archivo({
  subsets: ["latin"],
  variable: "--fuente-rotulo",
  weight: ["700", "800", "900"],
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--fuente-texto",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--fuente-datos",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Yasta | Técnicos a domicilio en Piura",
    template: "%s | Yasta",
  },
  description:
    "Conectamos clientes con técnicos independientes verificados: electricistas, gasfiteros, pintores y más. Servicio rápido, seguro y con pago protegido.",
  keywords: [
    "técnicos a domicilio",
    "Piura",
    "electricistas",
    "gasfiteros",
    "servicios del hogar",
    "Yasta",
  ],
  applicationName: "Yasta",
  openGraph: {
    type: "website",
    locale: "es_PE",
    siteName: "Yasta",
    title: "Yasta | Técnicos a domicilio en Piura",
    description: "Tu técnico de confianza, a un tap. Pago protegido y técnicos verificados.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f1c" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${archivo.variable} ${inter.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Fija el tema antes del primer pintado para evitar el destello blanco. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <a href="#contenido" className="solo-lectores">
          Saltar al contenido
        </a>
        <ProveedorTostadas>{children}</ProveedorTostadas>
      </body>
    </html>
  );
}
