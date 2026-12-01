/**
 * F1.3 · Rotas de autenticação (/nova/api/auth/*), servidas pelo Better Auth.
 * Sem cadastro aberto (D2): contas só por LF-01B. Ver
 * src/server/identidade/auth.ts.
 *
 * Normalização do caminho, só aqui, sem mudar a configuração das telas:
 * - o Next 16 entrega `request.url` sem o basePath (`/api/auth/...`), mas o
 *   Better Auth usa o caminho público `/nova/api/auth` para montar links (o
 *   do convite, por exemplo): o prefixo é recolocado;
 * - o Portal usa `trailingSlash: true`: o Next entrega `/sign-in/email/`, e o
 *   Better Auth reconhece `/sign-in/email`: a barra final é retirada.
 */
import { toNextJsHandler } from "better-auth/next-js";
import { autenticacao } from "@/server/identidade/instancia";

export const dynamic = "force-dynamic";

/** Mesmo valor de `basePath` em next.config.ts. */
const BASE_PATH = "/nova";

async function normalizar(r: Request): Promise<Request> {
  const u = new URL(r.url);
  let caminho = u.pathname.replace(/\/+$/, "") || "/";
  if (!caminho.startsWith(BASE_PATH + "/")) caminho = BASE_PATH + caminho;
  if (caminho === u.pathname) return r;
  u.pathname = caminho;
  const corpo =
    r.method === "GET" || r.method === "HEAD" ? undefined : await r.arrayBuffer();
  return new Request(u, { method: r.method, headers: r.headers, body: corpo });
}

const rotas = () => toNextJsHandler(autenticacao());

export const GET = async (r: Request) => rotas().GET(await normalizar(r));
export const POST = async (r: Request) => rotas().POST(await normalizar(r));
