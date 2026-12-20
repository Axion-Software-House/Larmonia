/**
 * Módulo do professor · GET /api/professor/pendencias/: pendências e
 * novidades do professor da sessão (P-01, P-02, P-11, P-18), da mesma fonte
 * para todas as telas. Regras em src/server/servicos/professor/pendencias.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarPendencias } from "@/server/servicos/professor/pendencias";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarPendencias(db, sessao));
}
