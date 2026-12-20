/**
 * D-02 · GET /api/direcao/situacoes/: todos os pedidos de apoio, com a decisão
 * institucional vigente, o estado da situação e os impedimentos ativos. Só a
 * Direção. Regras em src/server/servicos/direcao/situacoes.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarSituacoes } from "@/server/servicos/direcao/situacoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarSituacoes(db, sessao));
}
