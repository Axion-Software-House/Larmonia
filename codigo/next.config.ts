import type { NextConfig } from "next";

// F1.2: execução com servidor (sem `output: "export"`). A exportação estática
// do protótipo continua reproduzível nos commits 71796a1 e 592f6ad.
const config: NextConfig = {
  basePath: "/nova",
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
  devIndicators: false,
  // Driver do banco fica fora do pacote do servidor (somente Node).
  serverExternalPackages: ["pg"],
  // CA pública do banco gerenciado (sslrootcert relativo à raiz do app).
  // Ver docs/IMPLANTACAO-VERCEL.md.
  outputFileTracingIncludes: { "/**": ["./certs/**"] },
  allowedDevOrigins: ["terminal.local"],
  // O Portal vive em /nova; a raiz do domínio leva até ele.
  async redirects() {
    return [
      { source: "/", destination: "/nova/", permanent: false, basePath: false },
    ];
  },
};
export default config;
