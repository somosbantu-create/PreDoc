import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite subir uma segunda cópia para testes (outra porta, outra pasta de dados) sem derrubar a principal.
  distDir: process.env.DOCPREPRO_DIST || '.next',
};

export default nextConfig;
