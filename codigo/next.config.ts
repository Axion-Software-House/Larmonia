import type { NextConfig } from "next";

// F1.2: execução com servidor (sem `output: "export"`). A exportação estática
// do protótipo continua reproduzível nos commits 71796a1 e 592f6ad.
//
// 06/12/2026: o Portal saiu de /nova e passou a viver na raiz do domínio
// (/login/, /professor/inicio/, /api/...), a pedido do responsável pelo
// projeto. Endereços antigos com /nova continuam funcionando na transição:
// - telas: redirecionadas para o mesmo caminho sem /nova;
// - API (webhooks do Emusys, cron e links já enviados por e-mail):
//   reescritas sem redirecionar, porque quem chama pode não seguir
//   redirecionamento nem repetir o POST.
const config: NextConfig = {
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
  async redirects() {
    return [
      { source: "/nova", destination: "/", permanent: false },
      { source: "/nova/:path((?!api/).*)", destination: "/:path", permanent: false },
    ];
  },
  async rewrites() {
    return [{ source: "/nova/api/:path*", destination: "/api/:path*" }];
  },
};
export default config;
