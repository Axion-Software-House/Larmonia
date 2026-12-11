/**
 * F2 · GET /api/coordenacao/jornadas/: lista Jornadas nos núcleos vigentes
 * da sessão (Direção: todas).
 */
import { comSessao } from "@/server/http/rota";
import { listarJornadasCoordenacao } from "@/server/servicos/coordenacao/jornadas";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarJornadasCoordenacao(db, sessao));
}
