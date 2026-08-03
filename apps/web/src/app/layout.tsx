import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yasta | Técnicos a domicilio en Piura",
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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
