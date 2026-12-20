/**
 * S-02 · GET /api/avisos/?area=professor|coordenacao|direcao:
 * avisos da sessão na área consultada e marcas de leitura do próprio usuário.
 */
import { comSessao } from "@/server/http/rota";
import { listarAvisos } from "@/server/servicos/avisos";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const area = new URL(r.url).searchParams.get("area");
  return comSessao(r, (db, sessao) => listarAvisos(db, sessao, area));
}
