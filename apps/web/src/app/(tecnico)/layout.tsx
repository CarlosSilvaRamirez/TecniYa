import { requiereRol } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";

export default async function TecnicoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await requiereRol("technician");

  return (
    <>
      <CabeceraApp sesion={sesion} />
      {children}
    </>
  );
}
