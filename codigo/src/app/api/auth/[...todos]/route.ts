/**
 * F1.3 · Rotas de autenticação (/api/auth/*), servidas pelo Better Auth.
 * Sem cadastro aberto (D2): contas só por LF-01B. Ver
 * src/server/identidade/auth.ts.
 *
 * Normalização do caminho, só aqui, sem mudar a configuração das telas: o
 * Portal usa `trailingSlash: true`, então o Next entrega `/sign-in/email/`, e
 * o Better Auth reconhece `/sign-in/email`: a barra final é retirada. (Desde
 * 06/12/2026 o Portal não usa mais basePath; as rotas ficam na raiz.)
 */
import { toNextJsHandler } from "better-auth/next-js";
import { autenticacao } from "@/server/identidade/instancia";

export const dynamic = "force-dynamic";

async function normalizar(r: Request): Promise<Request> {
  const u = new URL(r.url);
  const caminho = u.pathname.replace(/\/+$/, "") || "/";
  if (caminho === u.pathname) return r;
  u.pathname = caminho;
  const corpo =
    r.method === "GET" || r.method === "HEAD" ? undefined : await r.arrayBuffer();
  return new Request(u, { method: r.method, headers: r.headers, body: corpo });
}

const rotas = () => toNextJsHandler(autenticacao());

export const GET = async (r: Request) => rotas().GET(await normalizar(r));
export const POST = async (r: Request) => rotas().POST(await normalizar(r));
