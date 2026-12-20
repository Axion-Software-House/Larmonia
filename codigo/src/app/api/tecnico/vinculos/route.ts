/**
 * T-02 · vínculos, matrículas minimizadas e Jornadas por referência técnica.
 * GET /api/tecnico/vinculos/ · Técnico ou Direção. Regras em
 * src/server/servicos/tecnico/paineis.ts.
 */
import { comSessao } from "@/server/http/rota";
import { listarVinculos } from "@/server/servicos/tecnico/paineis";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarVinculos(db, sessao));
}
