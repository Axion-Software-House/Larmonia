/**
 * F2 · C-14 (ESC-36) · GET /api/coordenacao/transicoes/: substituições e
 * trocas definitivas de titularidade nos núcleos vigentes da sessão.
 */
import { comSessao } from "@/server/http/rota";
import { listarTransicoesCoordenacao } from "@/server/servicos/coordenacao/transicoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarTransicoesCoordenacao(db, sessao));
}
