/**
 * C-10 · GET /nova/api/coordenacao/inconsistencias/?abertas=1:
 * inconsistências dos núcleos da sessão (Direção: todas), com o histórico.
 * Regras em src/server/servicos/coordenacao/inconsistencias.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarInconsistencias } from "@/server/servicos/coordenacao/inconsistencias";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const abertas = new URL(r.url).searchParams.get("abertas") === "1";
  return comSessao(r, (db, sessao) => listarInconsistencias(db, sessao, { abertas }));
}
