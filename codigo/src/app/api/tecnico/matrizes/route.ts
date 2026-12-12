/**
 * T-03 · versão vigente de cada matriz MIL publicada.
 * GET /api/tecnico/matrizes/ · Técnico ou Direção. Regras em
 * src/server/servicos/tecnico/paineis.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarMatrizesPublicadas } from "@/server/servicos/tecnico/paineis";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarMatrizesPublicadas(db, sessao));
}
