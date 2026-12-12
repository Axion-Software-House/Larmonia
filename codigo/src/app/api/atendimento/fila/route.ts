/**
 * A-01 · GET /api/atendimento/fila/: inconsistências encaminhadas ao
 * Atendimento, com o encaminhamento da Coordenação e os retornos.
 * Regras em src/server/servicos/atendimento/fila.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarFilaAtendimento } from "@/server/servicos/atendimento/fila";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarFilaAtendimento(db, sessao));
}
