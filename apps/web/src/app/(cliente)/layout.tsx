import { requiereRol } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";

export default async function ClienteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await requiereRol("client");

  return (
    <>
      <CabeceraApp sesion={sesion} />
      {children}
    </>
  );
}
