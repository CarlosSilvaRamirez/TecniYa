import { requiereRol } from "@/lib/auth";
import { CabeceraApp } from "@/components/cabecera-app";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = await requiereRol("admin");

  return (
    <>
      <CabeceraApp sesion={sesion} />
      {children}
    </>
  );
}
