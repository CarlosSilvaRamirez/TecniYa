import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El paquete compartido se distribuye como código TypeScript sin compilar.
  transpilePackages: ["@yasta/shared"],
};

export default nextConfig;
